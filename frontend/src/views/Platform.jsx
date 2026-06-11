import React, { useEffect, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { api } from "../lib/api.js";
import Stars from "../components/Stars.jsx";

const BIAS_LABELS = {
  ios_worse: "Worse on iOS",
  android_worse: "Worse on Android",
  cross_platform: "Cross-platform",
  ios_only: "iOS only",
  android_only: "Android only",
};

export default function Platform() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.platform().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="error-banner">{error}</div>;
  if (!data) return <div className="loading">Loading platform comparison...</div>;

  const versionChart = data.version_issues.map((v) => ({
    label: `${v.platform} ${v.version}`,
    average_rating: v.average_rating,
    one_star: v.one_star,
    count: v.count,
  }));

  return (
    <div>
      <div className="metric-grid" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
        <div className="metric-card" style={{ borderTop: "3px solid #3730a3" }}>
          <div className="metric-label">iOS</div>
          <div className="metric-value">{data.ios.average_rating.toFixed(1)}★ <span style={{ fontSize: 14, color: "var(--text-muted)", fontWeight: 500 }}>· {data.ios.count} reviews</span></div>
          <div className="metric-sub"><Stars value={data.ios.average_rating} showNumber={false} /></div>
        </div>
        <div className="metric-card" style={{ borderTop: "3px solid #0fb59c" }}>
          <div className="metric-label">Android</div>
          <div className="metric-value">{data.android.average_rating.toFixed(1)}★ <span style={{ fontSize: 14, color: "var(--text-muted)", fontWeight: 500 }}>· {data.android.count} reviews</span></div>
          <div className="metric-sub"><Stars value={data.android.average_rating} showNumber={false} /></div>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 14 }}>
        <ComplaintList title="Top iOS complaints" items={data.ios_top_complaints} />
        <ComplaintList title="Top Android complaints" items={data.android_top_complaints} />
      </div>

      <div className="grid-2" style={{ marginTop: 14 }}>
        <ComplaintList title="iOS strengths" items={data.ios_top_positive} positive />
        <ComplaintList title="Android strengths" items={data.android_top_positive} positive />
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="card-title">Theme deltas — where does each platform diverge?</div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: "left", color: "var(--text-muted)", fontSize: 11, textTransform: "uppercase", letterSpacing: 0.6 }}>
                <th style={{ padding: "8px 12px", borderBottom: "1px solid var(--border)" }}>Theme</th>
                <th style={{ padding: "8px 12px", borderBottom: "1px solid var(--border)" }}>iOS</th>
                <th style={{ padding: "8px 12px", borderBottom: "1px solid var(--border)" }}>Android</th>
                <th style={{ padding: "8px 12px", borderBottom: "1px solid var(--border)" }}>Bias</th>
              </tr>
            </thead>
            <tbody>
              {data.theme_deltas.map((d) => (
                <tr key={d.theme}>
                  <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--border)", textTransform: "capitalize" }}>{d.theme}</td>
                  <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--border)" }}>{d.ios_count} · {d.ios_average !== null ? d.ios_average.toFixed(1) + "★" : "—"}</td>
                  <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--border)" }}>{d.android_count} · {d.android_average !== null ? d.android_average.toFixed(1) + "★" : "—"}</td>
                  <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--border)" }}>
                    <span className={`bias bias-${d.bias}`}>{BIAS_LABELS[d.bias]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="card-title">Version-specific issues</div>
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={versionChart} margin={{ top: 6, right: 12, left: -16, bottom: 30 }}>
              <CartesianGrid stroke="#e4e8ef" strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} angle={-25} textAnchor="end" interval={0} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="average_rating" name="Avg rating" fill="#0a3d62" />
              <Bar dataKey="one_star" name="1★ count" fill="#dc2626" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function ComplaintList({ title, items, positive }) {
  return (
    <div className="card">
      <div className="card-title">{title}</div>
      {items.length === 0 ? <div style={{ color: "var(--text-muted)", fontSize: 13 }}>No themes met the threshold.</div> : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {items.map((t) => (
            <div key={t.theme} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
              <div style={{ textTransform: "capitalize", fontWeight: 600 }}>{t.theme}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{t.count} reviews</span>
                <Stars value={t.average_rating} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
