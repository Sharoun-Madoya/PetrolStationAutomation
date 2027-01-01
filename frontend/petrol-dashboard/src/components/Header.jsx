import { useState, useEffect } from "react";

export default function Header({ stationName, isUsingMock }) {
  const [now, setNow] = useState(new Date());

  // Runs once on mount: updates the clock every 1 second (1000ms)
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    // Cleanup function stops the timer when the component unmounts
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="header">
      <div>
        <h1 className="header-title">{stationName}</h1>
        <p className="header-subtitle">
          Smart Fuel Monitoring &amp; Automated Dispensing Dashboard
        </p>
      </div>

      <div className="header-right">
        <span className={`live-badge ${isUsingMock ? "badge-amber" : "badge-green"}`}>
          <span className="pulse-dot" />
          {isUsingMock ? "Demo Mode (Backend Offline)" : "Live Backend Connected"}
        </span>
        <div className="clock-box">
          <div className="clock-time">{now.toLocaleTimeString()}</div>
          <div className="clock-date">
            {now.toLocaleDateString(undefined, {
              weekday: "short",
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </div>
        </div>
      </div>
    </header>
  );
}