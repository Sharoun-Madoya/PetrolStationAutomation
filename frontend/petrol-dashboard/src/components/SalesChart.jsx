export default function SalesChart({ transactions }) {
  // Group PAID transactions by pump_id
  const totalsByPump = {};
  transactions.forEach((tx) => {
    if (tx.status === "PAID") {
      totalsByPump[tx.pump_id] = (totalsByPump[tx.pump_id] || 0) + Number(tx.amount);
    }
  });

  const entries = Object.entries(totalsByPump);
  const maxVal = Math.max(...entries.map(([, val]) => val), 1);

  return (
    <section className="card">
      <h2 className="section-title">Paid M-Pesa Sales by Pump (KES)</h2>

      {entries.length === 0 ? (
        <p className="empty-text">No paid transactions yet.</p>
      ) : (
        <div className="bar-chart">
          {entries.map(([pump, amount]) => {
            const heightPct = (amount / maxVal) * 100;
            return (
              <div key={pump} className="bar-column">
                <span className="bar-value">KES {amount.toLocaleString()}</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ height: `${heightPct}%` }} />
                </div>
                <span className="bar-label">{pump}</span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}