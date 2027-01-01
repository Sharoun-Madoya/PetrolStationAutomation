// Vite exposes environment variables starting with VITE_ via import.meta.env
const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Reusable helper so we don't repeat fetch/error handling everywhere
async function fetchJSON(endpoint) {
  const response = await fetch(`${BASE_URL}${endpoint}`);
  if (!response.ok) {
    throw new Error(`Server returned ${response.status} for ${endpoint}`);
  }
  return response.json();
}

// Fetches the combined dashboard summary from your Flask backend:
// GET /api/dashboard/summary -> { tanks: [], transactions: [], alerts: [] }
export async function getDashboardSummary() {
  return fetchJSON("/api/dashboard/summary");
}

// Convenience wrappers matching the structure of your dashboard widgets
export async function getPumps() {
  const data = await getDashboardSummary();
  return data.tanks || [];
}

export async function getSales() {
  const data = await getDashboardSummary();
  return data.transactions || [];
}

export async function getAlerts() {
  const data = await getDashboardSummary();
  return data.alerts || [];
}

// Sample fallback data used only if the Flask backend is offline
export const MOCK_DATA = {
  tanks: [
    { id: 1, tank_id: "PUMP-1 (Super Petrol)", level_percent: 78.4, temperature_c: 24.2, water_detected: 0, recorded_at: new Date().toISOString() },
    { id: 2, tank_id: "PUMP-2 (Diesel)", level_percent: 22.1, temperature_c: 25.0, water_detected: 0, recorded_at: new Date().toISOString() },
    { id: 3, tank_id: "PUMP-3 (Kerosene)", level_percent: 12.5, temperature_c: 24.8, water_detected: 0, recorded_at: new Date().toISOString() },
    { id: 4, tank_id: "PUMP-4 (Super Petrol)", level_percent: 64.0, temperature_c: 23.9, water_detected: 0, recorded_at: new Date().toISOString() },
  ],
  transactions: [
    { id: 1, pump_id: "PUMP-1", amount: 2500, status: "PAID", receipt: "SJK8291AB", created_at: new Date().toISOString() },
    { id: 2, pump_id: "PUMP-2", amount: 4200, status: "PAID", receipt: "SJK8292CD", created_at: new Date().toISOString() },
    { id: 3, pump_id: "PUMP-1", amount: 1500, status: "PAID", receipt: "SJK8293EF", created_at: new Date().toISOString() },
    { id: 4, pump_id: "PUMP-4", amount: 3000, status: "PENDING", receipt: null, created_at: new Date().toISOString() },
    { id: 5, pump_id: "PUMP-3", amount: 1800, status: "PAID", receipt: "SJK8294GH", created_at: new Date().toISOString() },
  ],
  alerts: [
    { id: 1, severity: "CRITICAL", message: "PUMP-3 (Kerosene) below 15% (12.5%). Urgent depot dispatch required.", created_at: new Date().toISOString() },
    { id: 2, severity: "WARNING", message: "PUMP-2 (Diesel) below 25% (22.1%). Schedule reorder soon.", created_at: new Date().toISOString() },
  ],
};