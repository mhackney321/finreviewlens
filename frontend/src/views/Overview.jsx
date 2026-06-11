import React, { useEffect, useState } from "react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { api } from "../lib/api.js";
import Stars from "../components/Stars.jsx";
import { PlatformBadge } from "../components/Badges.jsx";
import { formatRelative } from "../lib/format.js";

export default function Overview({ onOpenReview }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.overview().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="error-banner">Failed to load overview: {error}</div>;
  if (!data) return <div className="loading">Loading dashboard...</div>;

  const { rating_summary, volume_over_time, top_complaints, top_positive, recent_critical } = data;
  const max = Math.max(...rating_summary.distribution.map((d) => d.count), 1);

  return (
    <div>
      <div className="metric-grid">
        <Metric label="Total reviews" value={rating_summary.total} sub="Across iOS and Android" />
        <Metric label="Average rating" value={`${rating_summary.average_rating.toFixed(1)}★`} sub={<Stars value={rating_summary.average_rating} showNumber={false} />} />
        <Metric label="iOS average" value={`${rating_summary.ios_average.toFixed(1)}★`} sub={`${rating_summary.ios_count} reviews`} />
        <Metric label="Android average" value={`${rating_summary.android_average.toFixed(1)}★`} sub={`${rating_summary.android_count} reviews`} />
      </div>

      <div className="grid-2" style={{ marginBottom: 14 }}>
        <div className="card">
          <div className="card-title">Rating distribution <span className="muted">{rating_summary.total} reviews</span></div>
          <div className="distribution">
            {[5, 4, 3, 2, 1].map((rating) => {
              const row = rating_summary.distribution.find((d) => d.rating === rating);
              const pct = (row.count / max) * 100;
              return (
                <div className="bar-row" key={rating}>
                  <span><Stars value={rating} showNumber={false} size={12} /></span>
                  <div className={`bar r${rating}`}><div style={{ width: `${pct}%` }} /></div>
                  <span style={{ textAlign: "right", color: "var(--text-muted)" }}>{row.count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div className="card-title">Review volume over time <span className="muted">weekly</span></div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={volume_over_time} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#e4e8ef" strokeDasharray="3 3" />
                <XAxis dataKey="week" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line dataKey="ios" name="iOS" stroke="#3730a3" strokeWidth={2} dot={false} />
                <Line dataKey="android" name="Android" stroke="#0fb59c" strokeWidth={2} dot={false} />
                <Line dataKey="total" name="Total" stroke="#0a3d62" strokeWidth={2} strokeDasharray="3 3" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 14 }}>
        <div className="card">
          <div className="card-title">Top complaint themes</div>
          <ThemeMiniList items={top_complaints} negative />
        </div>
        <div className="card">
          <div className="card-title">Top positive themes</div>
          <ThemeMiniList items={top_positive} />
        </div>
      </div>

      <div className="card">
        <div className="card-title">Recent critical reviews <span className="muted">1-2★, newest first</span></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {recent_critical.length === 0 && <div className="empty"><div className="title">No critical reviews</div>The app has no recent 1-2★ reviews.</div>}
          {recent_critical.map((r) => (
            <button key={r.id} onClick={() => onOpenReview(r)} className="review-row" style={{ padding: 12, gridTemplateColumns: "1fr auto", textAlign: "left", font: "inherit", border: "1px solid var(--border)" }}>
              <div>
                <div className="row-meta">
                  <Stars value={r.rating} />
                  <PlatformBadge platform={r.platform} />
                  <span className="badge" style={{ background: "var(--surface-2)" }}>v{r.app_version}</span>
                  <span className="badge" style={{ textTransform: "capitalize" }}>{r.theme}</span>
                </div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>{r.title}</div>
              </div>
              <div className="row-side">
                <div className="when">{formatRelative(r.review_date)}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value, sub }) {
  return (
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      <div className="metric-sub">{sub}</div>
    </div>
  );
}

function ThemeMiniList({ items, negative }) {
  if (!items || items.length === 0) {
    return <div className="empty"><div className="title">No themes here</div>None met the threshold.</div>;
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {items.map((t) => (
        <div key={t.theme} style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 12, alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
          <div>
            <div style={{ fontWeight: 600, textTransform: "capitalize" }}>{t.theme}</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{t.count} reviews · iOS {t.ios_count} / Android {t.android_count}</div>
          </div>
          <Stars value={t.average_rating} />
          <span className="badge" style={{ color: negative ? "var(--danger)" : "var(--success)" }}>{negative ? "Pain" : "Strength"}</span>
        </div>
      ))}
    </div>
  );
}
