function getStatus(level, waterDetected) {
    
  if (waterDetected || level < 15) return { label: "CRITICAL", cls: "status-red" };
  if (level < 25) return { label: "LOW STOCK", cls: "status-amber" };
  return { label: "HEALTHY", cls: "status-green" };
}

export default function PumpGrid({ tanks }) {
  if (tanks.length === 0) {
    return (
      <div className="card">
        <h2 className="section-title">Pump &amp; Tank Status</h2>
        <p className="empty-text">No tank sensor readings recorded yet.</p>
      </div>
    );
  }

  return (
    <section className="card">
      <h2 className="section-title">Pump &amp; Tank Status</h2>
      <div className="pump-grid">
        {tanks.map((tank) => {
          const status = getStatus(tank.level_percent, tank.water_detected);
          return (
            <div key={tank.id || tank.tank_id} className={`pump-card ${status.cls}`}>
              <div className="pump-card-top">
                <strong className="pump-name">{tank.tank_id}</strong>
                <span className={`status-pill ${status.cls}`}>
                  <span className="pulse-dot-sm" />
                  {status.label}
                </span>
              </div>

              <div className="level-text">{Number(tank.level_percent).toFixed(1)}% Full</div>

              {/* Simple CSS progress bar representing fuel level */}
              <div className="progress-track">
                <div
                  className={`progress-fill ${status.cls}`}
                  style={{ width: `${Math.min(100, Math.max(0, tank.level_percent))}%` }}
                />
              </div>

              <div className="pump-meta">
                <span>Temp: {tank.temperature_c}°C</span>
                <span>Water: {tank.water_detected ? "DETECTED" : "Clear"}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
