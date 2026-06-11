import React, { useEffect, useState } from "react";
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, ZAxis, Tooltip, CartesianGrid, ReferenceLine } from "recharts";
import { api } from "../lib/api.js";
import Stars from "../components/Stars.jsx";

export default function Prioritization() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.prioritization().then((d) => setData(d.items)).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="error-banner">{error}</div>;
  if (!data) return <div className="loading">Loading prioritization...</div>;

  const max = Math.max(...data.map((d) => d.priority_score), 1);
  const matrix = data.map((d) => ({
    x: d.count,
    y: 5 - d.average_rating,
    z: Math.max(40, d.priority_score * 4),
    theme: d.theme,
    score: d.priority_score,
  }));

  return (
    <div>
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-title">Impact / Severity matrix <span className="muted">bubble size = priority score</span></div>
        <div className="chart-wrap" style={{ height: 320 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 8, right: 18, bottom: 30, left: 0 }}>
              <CartesianGrid stroke="#e4e8ef" strokeDasharray="3 3" />
              <XAxis type="number" dataKey="x" name="Reviews" tick={{ fontSize: 11 }}>
              </XAxis>
              <YAxis type="number" dataKey="y" name="Severity" domain={[0, 4]} tick={{ fontSize: 11 }} />
              <ZAxis type="number" dataKey="z" range={[40, 220]} />
              <Tooltip
                formatter={(value, name, ctx) => {
                  if (name === "Reviews") return [ctx.payload.x, name];
                  if (name === "Severity") return [(ctx.payload.y).toFixed(2), "Severity (5-avg)"];
                  return value;
                }}
                labelFormatter={() => ""}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const p = payload[0].payload;
                  return (
                    <div style={{ background: "#fff", border: "1px solid var(--border)", padding: 10, borderRadius: 6, fontSize: 12 }}>
                      <div style={{ fontWeight: 700, textTransform: "capitalize", marginBottom: 4 }}>{p.theme}</div>
                      <div>Reviews: {p.x}</div>
                      <div>Severity: {p.y.toFixed(2)}</div>
                      <div>Priority score: {p.score}</div>
                    </div>
                  );
                }}
              />
              <ReferenceLine y={2} stroke="#dc2626" strokeDasharray="3 3" />
              <Scatter data={matrix} fill="#0a3d62" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Ranked priorities <span className="muted">{data.length} themes</span></div>
        {data.map((p, i) => (
          <div className="pri-row" key={p.theme}>
            <div className="pri-rank">P{i + 1}</div>
            <div>
              <div style={{ fontWeight: 700, textTransform: "capitalize" }}>{p.theme}</div>
              <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 2 }}>
                {p.count} reviews · iOS {p.ios_count} / Android {p.android_count} · {p.one_two_star_share}% 1-2★ · avg value {p.avg_customer_value}
              </div>
              {p.suggested_next_action && <div style={{ fontSize: 12, color: "var(--accent)", marginTop: 4 }}>→ {p.suggested_next_action}</div>}
            </div>
            <Stars value={p.average_rating} />
            <div className="pri-bar-wrap"><div className="pri-bar" style={{ width: `${(p.priority_score / max) * 100}%` }} /></div>
            <div style={{ fontWeight: 700, color: "var(--accent)", minWidth: 40, textAlign: "right" }}>{p.priority_score}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
