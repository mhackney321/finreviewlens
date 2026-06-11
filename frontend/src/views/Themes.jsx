import React, { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import Stars from "../components/Stars.jsx";

export default function Themes({ refreshKey }) {
  const [themes, setThemes] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.themes().then((d) => setThemes(d.themes)).catch((e) => setError(e.message));
  }, [refreshKey]);

  if (error) return <div className="error-banner">{error}</div>;
  if (!themes) return <div className="loading">Loading themes...</div>;
  if (themes.length === 0) return <div className="empty"><div className="title">No themes yet</div></div>;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      {themes.map((t) => {
        const total = t.ios_count + t.android_count;
        const iosPct = total ? (t.ios_count / total) * 100 : 0;
        return (
          <div key={t.theme} className="theme-card">
            <h3>{t.theme}</h3>
            <div style={{ display: "flex", gap: 8, alignItems: "center", color: "var(--text-muted)", fontSize: 12 }}>
              <Stars value={t.average_rating} />
              <span>•</span>
              <span>{t.count} reviews</span>
            </div>
            <div className="stats">
              <div className="stat"><div className="label">Avg rating</div><div className="value">{t.average_rating.toFixed(1)}★</div></div>
              <div className="stat"><div className="label">1-2★</div><div className="value">{t.one_star + t.two_star}</div></div>
              <div className="stat"><div className="label">5★</div><div className="value">{t.five_star}</div></div>
              <div className="stat"><div className="label">Platform</div>
                <div className="value" style={{ fontSize: 12, fontWeight: 600 }}>iOS {t.ios_count} · Android {t.android_count}</div>
              </div>
            </div>
            <div style={{ height: 6, background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 999, overflow: "hidden", marginBottom: 12 }}>
              <div style={{ width: `${iosPct}%`, height: "100%", background: "#3730a3", display: "inline-block", verticalAlign: "top" }} />
              <div style={{ width: `${100 - iosPct}%`, height: "100%", background: "#0fb59c", display: "inline-block", verticalAlign: "top" }} />
            </div>
            {t.representative_quote && (
              <blockquote>
                <div style={{ fontWeight: 600, color: "var(--text)", marginBottom: 4 }}>“{t.representative_quote.title}”</div>
                <div>{t.representative_quote.excerpt}</div>
                <div style={{ marginTop: 6, fontSize: 11, color: "var(--text-subtle)" }}>{t.representative_quote.platform} · {t.representative_quote.rating}★</div>
              </blockquote>
            )}
            {t.suggested_next_action && (
              <div className="next-action">→ {t.suggested_next_action}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
