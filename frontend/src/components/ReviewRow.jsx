import React from "react";
import Stars from "./Stars.jsx";
import { PlatformBadge, StatusBadge, SentimentBadge, ThemeBadge, PriorityBadge } from "./Badges.jsx";
import { formatRelative } from "../lib/format.js";

export default function ReviewRow({ review, onOpen }) {
  return (
    <button className="review-row" onClick={() => onOpen(review)} aria-label={`Open review ${review.title}`} style={{ textAlign: "left", width: "100%", border: "1px solid var(--border)", background: "var(--surface)", font: "inherit" }}>
      <div>
        <div className="row-meta">
          <Stars value={review.rating} />
          <PlatformBadge platform={review.platform} />
          <span className="badge" style={{ background: "var(--surface-2)" }}>v{review.app_version}</span>
          <SentimentBadge sentiment={review.sentiment} />
          <ThemeBadge theme={review.theme} />
          <StatusBadge status={review.status} />
          {review.priority && review.priority !== "low" && <PriorityBadge priority={review.priority} />}
        </div>
        <div className="row-title">{review.title}</div>
        <div className="row-body">{review.body}</div>
      </div>
      <div className="row-side">
        <div className="who">{review.reviewer_name}</div>
        <div className="when">{formatRelative(review.review_date)}</div>
        <div className="when" style={{ color: "var(--text-subtle)" }}>{review.customer_segment}</div>
      </div>
    </button>
  );
}
