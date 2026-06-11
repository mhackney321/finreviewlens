import React from "react";
import { titleCase } from "../lib/format.js";

export function PlatformBadge({ platform }) {
  return <span className={`badge platform-${platform}`}>{platform}</span>;
}

export function StatusBadge({ status }) {
  return <span className={`badge status-${status}`}>{titleCase(status)}</span>;
}

export function PriorityBadge({ priority }) {
  if (!priority) return null;
  return <span className={`badge priority-${priority}`}>{titleCase(priority)}</span>;
}

export function SentimentBadge({ sentiment }) {
  return <span className={`badge sentiment-${sentiment}`}>{titleCase(sentiment)}</span>;
}

export function ThemeBadge({ theme }) {
  return <span className="badge" style={{ textTransform: "capitalize" }}>{theme}</span>;
}
