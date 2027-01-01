export default function StatsRow({ totalSales, activePumps, avgFuelLevel, alertCount }) {

  const stats = [
    {
      label: "Total Sales Today",
      value: `KES ${totalSales.toLocaleString()}`,
      colorClass: "stat-teal",
    },
    {
      label: "Active Tanks / Pumps",
      value: activePumps,
      colorClass: "stat-blue",
    },
    {
      label: "Avg. Fuel Level",
      value: `${avgFuelLevel.toFixed(1)}%`,
      colorClass: avgFuelLevel < 25 ? "stat-red" : "stat-emerald",
    },
    {
      label: "Active Alerts",
      value: alertCount,
      colorClass: alertCount > 0 ? "stat-amber" : "stat-emerald",
    },
  ];

  return (
    <section className="stats-grid">
      {stats.map((item) => (
        <div key={item.label} className={`card stat-card ${item.colorClass}`}>
          <span className="stat-label">{item.label}</span>
          <strong className="stat-value">{item.value}</strong>
        </div>
      ))}
    </section>
  );
}