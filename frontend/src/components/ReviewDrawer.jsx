import React, { useEffect, useState } from "react";
import Stars from "./Stars.jsx";
import { PlatformBadge, StatusBadge, SentimentBadge, ThemeBadge, PriorityBadge } from "./Badges.jsx";
import { formatDate } from "../lib/format.js";
import { api } from "../lib/api.js";

export default function ReviewDrawer({ reviewId, meta, onClose, onUpdated }) {
  const [review, setReview] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    api.review(reviewId)
      .then((r) => { if (alive) { setReview(r); setLoading(false); } })
      .catch((e) => { if (alive) { setError(e.message); setLoading(false); } });
    return () => { alive = false; };
  }, [reviewId]);

  useEffect(() => {
    function handler(e) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  async function patch(field, value) {
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateReview(review.id, { [field]: value });
      setReview(updated);
      onUpdated?.(updated);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="drawer-mask" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label="Review details">
        <header>
          <div style={{ flex: 1 }}>
            <h2>{review?.title || (loading ? "Loading review..." : "Review")}</h2>
            {review && (
              <div className="meta">
                <Stars value={review.rating} />
                <PlatformBadge platform={review.platform} />
                <span className="badge">{review.device}</span>
                <span className="badge">v{review.app_version}</span>
                <SentimentBadge sentiment={review.sentiment} />
                <ThemeBadge theme={review.theme} />
                <StatusBadge status={review.status} />
                <PriorityBadge priority={review.priority} />
              </div>
            )}
          </div>
          <button className="icon-button" aria-label="Close" onClick={onClose}>×</button>
        </header>
        <div className="body">
          {error && <div className="error-banner">{error}</div>}
          {loading && <div className="loading">Loading review...</div>}
          {review && (
            <>
              <section>
                <h3>Reviewer</h3>
                <div className="grid">
                  <div className="field"><div className="label">Name</div><div className="value">{review.reviewer_name}</div></div>
                  <div className="field"><div className="label">Segment</div><div className="value">{review.customer_segment}</div></div>
                  <div className="field"><div className="label">Customer Value</div><div className="value">{review.customer_value} / 10</div></div>
                  <div className="field"><div className="label">Date</div><div className="value">{formatDate(review.review_date)}</div></div>
                </div>
              </section>

              <section>
                <h3>Review</h3>
                <div className="review-text">{review.body}</div>
              </section>

              <section>
                <h3>Suggested product interpretation</h3>
                <p>{review.suggested_interpretation}</p>
              </section>

              <section>
                <h3>Likely business impact</h3>
                <p>{review.business_impact}</p>
              </section>

              <section>
                <h3>Triage</h3>
                <div className="editor">
                  <div>
                    <label>Status</label>
                    <select value={review.status} disabled={saving} onChange={(e) => patch("status", e.target.value)}>
                      {meta?.statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label>Priority</label>
                    <select value={review.priority} disabled={saving} onChange={(e) => patch("priority", e.target.value)}>
                      {meta?.priorities.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="full">
                    <label>Theme</label>
                    <select value={review.theme} disabled={saving} onChange={(e) => patch("theme", e.target.value)}>
                      {meta?.themes.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
                {saving && <div style={{ marginTop: 8, fontSize: 12, color: "var(--text-muted)" }}>Saving...</div>}
              </section>
            </>
          )}
        </div>
        <footer>
          <button className="secondary" onClick={onClose}>Close</button>
        </footer>
      </aside>
    </>
  );
}
