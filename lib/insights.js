/**
 * Deterministic insight summary generators.
 * No paid AI. Pure aggregation over the review dataset.
 */

import {
  ratingSummary,
  topThemes,
  prioritization,
  platformComparison,
  recentCriticalReviews,
} from "./analytics.js";

const fmt = (n) => (Math.round(n * 10) / 10).toFixed(1);

function pct(part, whole) {
  if (!whole) return "0%";
  return `${Math.round((part / whole) * 100)}%`;
}

function lastNDays(reviews, n) {
  const now = Date.now();
  const cutoff = now - n * 24 * 60 * 60 * 1000;
  return reviews.filter((r) => new Date(r.review_date).getTime() >= cutoff);
}

export function weeklySummary(reviews) {
  const recent = lastNDays(reviews, 7);
  const prior = reviews.filter((r) => {
    const t = new Date(r.review_date).getTime();
    return t < Date.now() - 7 * 86400000 && t >= Date.now() - 14 * 86400000;
  });
  const summary = ratingSummary(recent);
  const topPain = topThemes(recent, { positive: false, limit: 3 });
  const topPositive = topThemes(recent, { positive: true, limit: 3 });

  const lines = [];
  lines.push("# Weekly App Review Summary");
  lines.push(`Window: last 7 days vs. prior 7 days`);
  lines.push("");
  lines.push("## Volume and ratings");
  lines.push(`- ${recent.length} reviews this week (prior week: ${prior.length})`);
  lines.push(`- Average rating: ${fmt(summary.average_rating)} / 5`);
  lines.push(`- iOS: ${fmt(summary.ios_average)} (${summary.ios_count} reviews)`);
  lines.push(`- Android: ${fmt(summary.android_average)} (${summary.android_count} reviews)`);
  lines.push("");
  lines.push("## Top complaint themes");
  if (topPain.length === 0) lines.push("- No complaint themes surfaced this week.");
  for (const t of topPain) {
    lines.push(`- ${t.theme}: ${t.count} reviews, ${fmt(t.average_rating)} avg`);
  }
  lines.push("");
  lines.push("## Top positive themes");
  if (topPositive.length === 0) lines.push("- No standout positive themes this week.");
  for (const t of topPositive) {
    lines.push(`- ${t.theme}: ${t.count} reviews, ${fmt(t.average_rating)} avg`);
  }
  lines.push("");
  const critical = recentCriticalReviews(recent, 3);
  lines.push("## Recent critical reviews");
  if (critical.length === 0) lines.push("- No 1-2 star reviews this week.");
  for (const r of critical) {
    lines.push(`- ${r.platform} ${r.app_version} • ${r.rating}★ • ${r.theme} — "${r.title}"`);
  }
  return lines.join("\n");
}

export function painPointsBrief(reviews, limit = 5) {
  const pri = prioritization(reviews).slice(0, limit);
  const lines = ["# Top Mobile App Pain Points", ""];
  pri.forEach((p, i) => {
    lines.push(`## ${i + 1}. ${p.theme}`);
    lines.push(`- Priority score: ${fmt(p.priority_score)}`);
    lines.push(`- ${p.count} reviews, ${fmt(p.average_rating)} avg rating`);
    lines.push(`- ${pct(p.one_two_star_share, 100)} of reviews are 1-2 stars`);
    lines.push(`- iOS / Android: ${p.ios_count} / ${p.android_count}`);
    if (p.representative_quote) {
      lines.push(`- Representative voice (${p.representative_quote.platform} ${p.representative_quote.rating}★): "${p.representative_quote.title}"`);
    }
    if (p.suggested_next_action) lines.push(`- Suggested next action: ${p.suggested_next_action}`);
    lines.push("");
  });
  return lines.join("\n");
}

export function platformBrief(reviews) {
  const cmp = platformComparison(reviews);
  const lines = ["# iOS vs Android Brief", ""];
  lines.push(`- iOS: ${cmp.ios.count} reviews, ${fmt(cmp.ios.average_rating)} avg`);
  lines.push(`- Android: ${cmp.android.count} reviews, ${fmt(cmp.android.average_rating)} avg`);
  lines.push("");
  lines.push("## Top iOS complaints");
  if (cmp.ios_top_complaints.length === 0) lines.push("- None below 3.0 avg.");
  for (const t of cmp.ios_top_complaints) {
    lines.push(`- ${t.theme} — ${fmt(t.average_rating)} avg across ${t.count} reviews`);
  }
  lines.push("");
  lines.push("## Top Android complaints");
  if (cmp.android_top_complaints.length === 0) lines.push("- None below 3.0 avg.");
  for (const t of cmp.android_top_complaints) {
    lines.push(`- ${t.theme} — ${fmt(t.average_rating)} avg across ${t.count} reviews`);
  }
  lines.push("");
  lines.push("## Platform-skewed themes");
  const skewed = cmp.theme_deltas.filter((d) => d.bias === "ios_worse" || d.bias === "android_worse");
  if (skewed.length === 0) lines.push("- No major skew detected.");
  for (const d of skewed.slice(0, 6)) {
    const label = d.bias === "ios_worse" ? "Worse on iOS" : "Worse on Android";
    lines.push(`- ${d.theme}: ${label} (iOS ${fmt(d.ios_average ?? 0)} vs Android ${fmt(d.android_average ?? 0)})`);
  }
  lines.push("");
  lines.push("## Version hotspots");
  for (const v of cmp.version_issues.slice(0, 5)) {
    lines.push(`- ${v.platform} ${v.version}: ${fmt(v.average_rating)} avg, ${v.one_star} one-star reviews across ${v.count} total`);
  }
  return lines.join("\n");
}

export function oneStarRootCause(reviews) {
  const ones = reviews.filter((r) => r.rating === 1);
  const themeMap = new Map();
  for (const r of ones) {
    if (!themeMap.has(r.theme)) themeMap.set(r.theme, []);
    themeMap.get(r.theme).push(r);
  }
  const sorted = [...themeMap.entries()].sort((a, b) => b[1].length - a[1].length);

  const lines = ["# 1-Star Review Root Cause Summary", ""];
  lines.push(`Total 1-star reviews: ${ones.length}`);
  lines.push("");
  for (const [theme, items] of sorted.slice(0, 6)) {
    lines.push(`## ${theme} (${items.length})`);
    const ios = items.filter((r) => r.platform === "iOS").length;
    const and = items.filter((r) => r.platform === "Android").length;
    lines.push(`- Platform split: iOS ${ios} / Android ${and}`);
    const versions = [...new Set(items.map((r) => r.app_version))].sort();
    lines.push(`- App versions: ${versions.join(", ")}`);
    const sample = items[0];
    lines.push(`- Sample voice: "${sample.title}" — ${sample.body.slice(0, 180)}${sample.body.length > 180 ? "..." : ""}`);
    if (sample.suggested_next_action) lines.push(`- Suggested next action: ${sample.suggested_next_action}`);
    lines.push("");
  }
  return lines.join("\n");
}

export function roadmapRecommendations(reviews) {
  const pri = prioritization(reviews);
  const top = pri.slice(0, 8);
  const lines = ["# Roadmap Recommendations", "", "Recommended ordered backlog based on review volume, severity, customer value, and strategic weight.", ""];
  top.forEach((p, i) => {
    lines.push(`## P${i + 1}. ${p.theme}`);
    lines.push(`- Score: ${fmt(p.priority_score)} | ${p.count} reviews | ${fmt(p.average_rating)} avg | ${p.one_two_star_share}% 1-2★`);
    lines.push(`- Suggested action: ${p.suggested_next_action || "Investigate further."}`);
    lines.push("");
  });
  return lines.join("\n");
}

export function executiveSummary(reviews) {
  const summary = ratingSummary(reviews);
  const cmp = platformComparison(reviews);
  const pri = prioritization(reviews).slice(0, 3);
  const ones = reviews.filter((r) => r.rating === 1).length;
  const fives = reviews.filter((r) => r.rating === 5).length;

  const lines = ["# Executive Summary — Mobile App Reviews", ""];
  lines.push(`Across ${summary.total} reviews, the mobile app holds an overall average of ${fmt(summary.average_rating)} / 5. iOS averages ${fmt(summary.ios_average)} (${summary.ios_count} reviews) while Android averages ${fmt(summary.android_average)} (${summary.android_count} reviews).`);
  lines.push("");
  lines.push(`Sentiment is bimodal: ${fives} five-star reviews praise mobile deposit, biometric login, and real-time alerts, while ${ones} one-star reviews concentrate on a small set of recurring failures.`);
  lines.push("");
  lines.push("## Top three priorities");
  pri.forEach((p, i) => {
    lines.push(`${i + 1}. **${p.theme}** — ${p.count} reviews, ${fmt(p.average_rating)} avg, ${p.one_two_star_share}% are 1-2★. ${p.suggested_next_action}`);
  });
  lines.push("");
  const skewed = cmp.theme_deltas.filter((d) => d.bias === "ios_worse" || d.bias === "android_worse").slice(0, 3);
  if (skewed.length) {
    lines.push("## Platform divergence to watch");
    for (const d of skewed) {
      const label = d.bias === "ios_worse" ? "underperforms on iOS" : "underperforms on Android";
      lines.push(`- ${d.theme} ${label} (iOS ${fmt(d.ios_average ?? 0)} vs Android ${fmt(d.android_average ?? 0)})`);
    }
    lines.push("");
  }
  lines.push("## Recommendation");
  lines.push("Direct the next two sprints at the top three themes above. Pair each with a measurable target (crash rate, balance lag SLA, fraud alert latency) so impact is visible in subsequent reviews.");
  return lines.join("\n");
}
