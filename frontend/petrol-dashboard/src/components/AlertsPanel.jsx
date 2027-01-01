export default function AlertsPanel({ alerts }) {
  return (
    <aside className="card alerts-panel">
      <h2 className="section-title">Recent Alerts</h2>

      {alerts.length === 0 ? (
        <p className="empty-text">All systems normal. No active alerts.</p>
      ) : (
        <ul className="alerts-list">
          {alerts.map((alert) => {
            const isCritical = alert.severity === "CRITICAL";
            return (
              <li
                key={alert.id}
                className={`alert-item ${isCritical ? "alert-critical" : "alert-warning"}`}
              >
                <div className="alert-top">
                  <span className="alert-badge">{alert.severity}</span>
                  <span className="alert-time">
                    {new Date(alert.created_at).toLocaleTimeString()}
                  </span>
                </div>
                <p className="alert-message">{alert.message}</p>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}