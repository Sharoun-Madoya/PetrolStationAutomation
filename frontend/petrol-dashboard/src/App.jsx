import { useState, useEffect } from "react";
import Header from "./components/Header";
import StatsRow from "./components/StatsRow";
import PumpGrid from "./components/PumpGrid";
import AlertsPanel from "./components/AlertsPanel";
import SalesChart from "./components/SalesChart";
import { getDashboardSummary, MOCK_DATA } from "./services/api";

export default function App() {
  const [data, setData] = useState({ tanks: [], transactions: [], alerts: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isUsingMock, setIsUsingMock] = useState(false);

  async function loadData() {
    try {
      const summary = await getDashboardSummary();
      setData(summary);
      setIsUsingMock(false);
      setError("");
    } catch (err) {
      // If the Flask backend isn't running yet, fall back to sample data
      setData(MOCK_DATA);
      setIsUsingMock(true);
      setError(`Could not reach backend (${err.message}). Showing sample data.`);
    } finally {
      setLoading(false);
    }
  }

  // Fetch immediately on load, then refresh every 10 seconds
  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, []);

  // Derive summary stats directly from the fetched arrays
  const totalSales = data.transactions
    .filter((tx) => tx.status === "PAID")
    .reduce((sum, tx) => sum + Number(tx.amount), 0);

  const avgFuelLevel =
    data.tanks.length > 0
      ? data.tanks.reduce((sum, t) => sum + Number(t.level_percent), 0) / data.tanks.length
      : 0;

  return (
    <div className="app-shell">
      <Header stationName="Nairobi Smart Petrol Station" isUsingMock={isUsingMock} />

      {error && <div className="info-banner">{error}</div>}

      {loading ? (
        <div className="loading-box">Loading station telemetry...</div>
      ) : (
        <main className="dashboard-content">
          <StatsRow
            totalSales={totalSales}
            activePumps={data.tanks.length}
            avgFuelLevel={avgFuelLevel}
            alertCount={data.alerts.length}
          />

          <div className="main-grid">
            <div className="left-column">
              <PumpGrid tanks={data.tanks} />
              <SalesChart transactions={data.transactions} />
            </div>
            <AlertsPanel alerts={data.alerts} />
          </div>
        </main>
      )}
    </div>
  );
}