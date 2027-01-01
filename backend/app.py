import base64
import os
import sqlite3
import time
from datetime import datetime
from flask import Flask, request, jsonify
import requests
from dotenv import load_dotenv
from flask_cors import CORS


CORS(app)
load_dotenv()
app = Flask(__name__)

DB_PATH = "station.db"
BASE_URL = "https://sandbox.safaricom.co.ke"
_token_cache = {"token": None, "expires_at": 0}


def init_db():
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                checkout_request_id TEXT UNIQUE,
                phone TEXT,
                amount INTEGER,
                pump_id TEXT,
                status TEXT DEFAULT 'PENDING',
                receipt TEXT,
                dispensed INTEGER DEFAULT 0,
                created_at TEXT
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS tank_readings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tank_id TEXT,
                level_percent REAL,
                temperature_c REAL,
                water_detected INTEGER,
                recorded_at TEXT
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                severity TEXT,
                message TEXT,
                created_at TEXT
            )
        """)


def get_access_token():
    now = time.time()
    if _token_cache["token"] and now < _token_cache["expires_at"]:
        return _token_cache["token"]

    key = os.getenv("DARAJA_CONSUMER_KEY")
    secret = os.getenv("DARAJA_CONSUMER_SECRET")
    auth = base64.b64encode(f"{key}:{secret}".encode()).decode()

    res = requests.get(
        f"{BASE_URL}/oauth/v1/generate?grant_type=client_credentials",
        headers={"Authorization": f"Basic {auth}"},
        timeout=15,
    )
    res.raise_for_status()
    data = res.json()
    _token_cache["token"] = data["access_token"]
    _token_cache["expires_at"] = now + int(data.get("expires_in", 3599)) - 60
    return _token_cache["token"]


def normalize_phone(phone: str) -> str:
    p = phone.strip().replace("+", "").replace(" ", "")
    if p.startswith("0"):
        return "254" + p[1:]
    return p


@app.post("/api/mpesa/stkpush")
def initiate_stk_push():
    body = request.get_json()
    phone = normalize_phone(body["phone"])
    amount = int(body["amount"])
    pump_id = body.get("pump_id", "PUMP-1")

    shortcode = os.getenv("DARAJA_SHORTCODE")
    passkey = os.getenv("DARAJA_PASSKEY")
    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    password = base64.b64encode(f"{shortcode}{passkey}{timestamp}".encode()).decode()

    payload = {
        "BusinessShortCode": shortcode,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount": amount,
        "PartyA": phone,
        "PartyB": shortcode,
        "PhoneNumber": phone,
        "CallBackURL": os.getenv("CALLBACK_URL"),
        "AccountReference": pump_id,
        "TransactionDesc": f"Fuel payment {pump_id}",
    }

    token = get_access_token()
    res = requests.post(
        f"{BASE_URL}/mpesa/stkpush/v1/processrequest",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
        timeout=20,
    )
    data = res.json()

    if data.get("ResponseCode") == "0":
        with sqlite3.connect(DB_PATH) as conn:
            conn.execute(
                """INSERT INTO transactions (checkout_request_id, phone, amount, pump_id, created_at)
                   VALUES (?, ?, ?, ?, ?)""",
                (data["CheckoutRequestID"], phone, amount, pump_id, datetime.now().isoformat()),
            )
    return jsonify(data), res.status_code


@app.post("/api/mpesa/callback")
def mpesa_callback():
    data = request.get_json(silent=True) or {}
    stk = data.get("Body", {}).get("stkCallback", {})
    checkout_id = stk.get("CheckoutRequestID")
    result_code = stk.get("ResultCode")

    receipt = None
    if result_code == 0:
        items = stk.get("CallbackMetadata", {}).get("Item", [])
        receipt = next((i["Value"] for i in items if i["Name"] == "MpesaReceiptNumber"), None)
        status = "PAID"
    else:
        status = "FAILED"

    # Idempotent update so duplicate callbacks never double-authorize the pump
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """UPDATE transactions SET status = ?, receipt = ?
               WHERE checkout_request_id = ? AND status = 'PENDING'""",
            (status, receipt, checkout_id),
        )

    return jsonify({"ResultCode": 0, "ResultDesc": "Accepted"})


@app.get("/api/pump/<pump_id>/authorize")
def check_pump_authorization(pump_id):
    """Microcontroller polls this endpoint to know when to trigger the relay."""
    with sqlite3.connect(DB_PATH) as conn:
        row = conn.execute(
            """SELECT id, amount, receipt FROM transactions
               WHERE pump_id = ? AND status = 'PAID' AND dispensed = 0
               ORDER BY id ASC LIMIT 1""",
            (pump_id,),
        ).fetchone()
        if not row:
            return jsonify({"authorize": False})
        tx_id, amount, receipt = row
        conn.execute("UPDATE transactions SET dispensed = 1 WHERE id = ?", (tx_id,))
        return jsonify({"authorize": True, "amount_kes": amount, "receipt": receipt})


@app.post("/api/sensors/tank")
def ingest_tank_reading():
    """Microcontroller POSTs fuel level, temperature, and water sensor readings here."""
    body = request.get_json()
    tank_id = body.get("tank_id", "TANK-1")
    level = float(body["level_percent"])
    temp = float(body.get("temperature_c", 25.0))
    water = int(body.get("water_detected", 0))
    now = datetime.now().isoformat()

    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """INSERT INTO tank_readings (tank_id, level_percent, temperature_c, water_detected, recorded_at)
               VALUES (?, ?, ?, ?, ?)""",
            (tank_id, level, temp, water, now),
        )
        # Automated threshold alerts
        if level < 15:
            conn.execute(
                "INSERT INTO alerts (severity, message, created_at) VALUES (?, ?, ?)",
                ("CRITICAL", f"{tank_id} below 15% ({level:.1f}%). Urgent depot dispatch required.", now),
            )
        elif level < 25:
            conn.execute(
                "INSERT INTO alerts (severity, message, created_at) VALUES (?, ?, ?)",
                ("WARNING", f"{tank_id} below 25% ({level:.1f}%). Schedule reorder soon.", now),
            )
        if water:
            conn.execute(
                "INSERT INTO alerts (severity, message, created_at) VALUES (?, ?, ?)",
                ("CRITICAL", f"Water ingress detected in {tank_id}!", now),
            )

    return jsonify({"status": "recorded"})


@app.get("/api/dashboard/summary")
def dashboard_summary():
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        tanks = [dict(r) for r in conn.execute(
            "SELECT * FROM tank_readings ORDER BY id DESC LIMIT 10"
        ).fetchall()]
        txs = [dict(r) for r in conn.execute(
            "SELECT * FROM transactions ORDER BY id DESC LIMIT 15"
        ).fetchall()]
        alerts = [dict(r) for r in conn.execute(
            "SELECT * FROM alerts ORDER BY id DESC LIMIT 10"
        ).fetchall()]
    return jsonify({"tanks": tanks, "transactions": txs, "alerts": alerts})


if __name__ == "__main__":
    init_db()
    app.run(port=5000, debug=True)