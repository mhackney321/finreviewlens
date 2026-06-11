import React, { useState } from "react";
import { api } from "../lib/api.js";

const INSIGHTS = [
  { type: "weekly_summary", label: "Weekly app review summary" },
  { type: "pain_points", label: "Top 5 mobile app pain points" },
  { type: "platform_brief", label: "iOS vs Android comparison" },
  { type: "one_star_root_cause", label: "1-star root cause summary" },
  { type: "roadmap", label: "Roadmap recommendations" },
  { type: "executive", label: "Executive summary" },
];

export default function Insights() {
  const [active, setActive] = useState(null);
  const [output, setOutput] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function run(type) {
    setActive(type);
    setLoading(true);
    setError(null);
    setOutput(null);
    try {
      const data = await api.insight(type);
      setOutput(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="insights-buttons">
        {INSIGHTS.map((i) => (
          <button key={i.type} className={active === i.type ? "primary" : "secondary"} onClick={() => run(i.type)}>{i.label}</button>
        ))}
      </div>

      {error && <div className="error-banner">{error}</div>}

      {!output && !loading && !error && (
        <div className="empty">
          <div className="title">Generate a deterministic summary</div>
          Pick any insight above. All summaries are computed locally from the review dataset.
        </div>
      )}

      {loading && <div className="loading">Generating insight...</div>}

      {output && (
        <div>
          <div style={{ marginBottom: 10, color: "var(--text-muted)", fontSize: 12 }}>
            Generated {new Date(output.generated_at).toLocaleString()} · type: {output.type}
          </div>
          <div className="insight-output">{output.markdown}</div>
        </div>
      )}
    </div>
  );
}
