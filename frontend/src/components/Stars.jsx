import React from "react";

export default function Stars({ value, showNumber = true, size = 14 }) {
  const v = Math.max(0, Math.min(5, Math.round(value || 0)));
  return (
    <span className="stars" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`star ${i <= v ? "on" : ""}`} style={{ fontSize: size }}>
          {i <= v ? "★" : "☆"}
        </span>
      ))}
      {showNumber && <span className="stars-num">{(value ?? 0).toFixed ? value.toFixed(1) : value}</span>}
    </span>
  );
}
