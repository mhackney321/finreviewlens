/**
 * Pure analytics functions over the review dataset.
 * No I/O — callers pass in `reviews` arrays so this is easily testable.
 */

import { VALID_THEMES } from "./store.js";

const round1 = (n) => Math.round(n * 10) / 10;
const avg = (arr) => (arr.length === 0 ? 0 : round1(arr.reduce((a, b) => a + b, 0) / arr.length));

export function ratingSummary(reviews) {
  const ios = reviews.filter((r) => r.platform === "iOS");
  const android = reviews.filter((r) => r.platform === "Android");
  const distribution = [1, 2, 3, 4, 5].map((rating) => ({
    rating,
    count: reviews.filter((r) => r.rating === rating).length,
  }));
  return {
    total: reviews.length,
    average_rating: avg(reviews.map((r) => r.rating)),
    ios_average: avg(ios.map((r) => r.rating)),
    android_average: avg(android.map((r) => r.rating)),
    ios_count: ios.length,
    android_count: android.length,
    distribution,
  };
}

export function reviewVolumeOverTime(reviews) {
  // Aggregate by ISO week (YYYY-Www) for a clean trend chart
  const buckets = new Map();
  for (const r of reviews) {
    const d = new Date(r.review_date);
    const week = isoWeekKey(d);
    if (!buckets.has(week)) buckets.set(week, { week, ios: 0, android: 0, total: 0 });
    const b = buckets.get(week);
    b.total += 1;
    if (r.platform === "iOS") b.ios += 1;
    else b.android += 1;
  }
  return [...buckets.values()].sort((a, b) => a.week.localeCompare(b.week));
}

function isoWeekKey(date) {
  // Returns "YYYY-Www"
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function topThemes(reviews, { positive = false, limit = 5 } = {}) {
  const groups = groupByTheme(reviews);
  const filtered = positive
    ? groups.filter((g) => g.average_rating >= 4)
    : groups.filter((g) => g.average_rating < 3);
  return filtered
    .sort((a, b) => (positive ? b.count - a.count : a.average_rating - b.average_rating || b.count - a.count))
    .slice(0, limit);
}

export function groupByTheme(reviews) {
  const map = new Map();
  for (const t of VALID_THEMES) map.set(t, []);
  for (const r of reviews) {
    if (!map.has(r.theme)) map.set(r.theme, []);
    map.get(r.theme).push(r);
  }
  return [...map.entries()].map(([theme, items]) => ({
    theme,
    count: items.length,
    average_rating: avg(items.map((r) => r.rating)),
    ios_count: items.filter((r) => r.platform === "iOS").length,
    android_count: items.filter((r) => r.platform === "Android").length,
    one_star: items.filter((r) => r.rating === 1).length,
    two_star: items.filter((r) => r.rating === 2).length,
    five_star: items.filter((r) => r.rating === 5).length,
    representative_quote: pickRepresentativeQuote(items),
    suggested_next_action: items[0]?.suggested_next_action || null,
  })).filter((g) => g.count > 0);
}

function pickRepresentativeQuote(items) {
  if (items.length === 0) return null;
  // Prefer a low-rating quote for negative themes, otherwise a high-rating one
  const sorted = [...items].sort((a, b) => a.rating - b.rating);
  const target = sorted[0].rating <= 2 ? sorted[0] : sorted[sorted.length - 1];
  return {
    review_id: target.id,
    rating: target.rating,
    platform: target.platform,
    title: target.title,
    excerpt: target.body.length > 220 ? target.body.slice(0, 217) + "..." : target.body,
  };
}

export function platformComparison(reviews) {
  const ios = reviews.filter((r) => r.platform === "iOS");
  const android = reviews.filter((r) => r.platform === "Android");

  const themeStats = (subset) => {
    const m = new Map();
    for (const r of subset) {
      if (!m.has(r.theme)) m.set(r.theme, { theme: r.theme, count: 0, sum: 0 });
      const e = m.get(r.theme);
      e.count += 1;
      e.sum += r.rating;
    }
    return [...m.values()].map((e) => ({
      theme: e.theme,
      count: e.count,
      average_rating: round1(e.sum / e.count),
    }));
  };

  const iosStats = themeStats(ios);
  const androidStats = themeStats(android);

  const iosTopComplaints = [...iosStats].filter((t) => t.average_rating < 3).sort((a, b) => a.average_rating - b.average_rating).slice(0, 5);
  const androidTopComplaints = [...androidStats].filter((t) => t.average_rating < 3).sort((a, b) => a.average_rating - b.average_rating).slice(0, 5);
  const iosTopPositive = [...iosStats].filter((t) => t.average_rating >= 4).sort((a, b) => b.count - a.count).slice(0, 5);
  const androidTopPositive = [...androidStats].filter((t) => t.average_rating >= 4).sort((a, b) => b.count - a.count).slice(0, 5);

  // Cross-platform delta on shared themes
  const iosByTheme = Object.fromEntries(iosStats.map((t) => [t.theme, t]));
  const androidByTheme = Object.fromEntries(androidStats.map((t) => [t.theme, t]));
  const allThemes = new Set([...Object.keys(iosByTheme), ...Object.keys(androidByTheme)]);
  const themeDeltas = [...allThemes].map((theme) => {
    const i = iosByTheme[theme] || { count: 0, average_rating: null };
    const a = androidByTheme[theme] || { count: 0, average_rating: null };
    let bias = "cross_platform";
    if (i.count > 0 && a.count > 0 && i.average_rating !== null && a.average_rating !== null) {
      const diff = i.average_rating - a.average_rating;
      if (diff <= -0.6) bias = "ios_worse";
      else if (diff >= 0.6) bias = "android_worse";
    } else if (i.count === 0 && a.count > 0) bias = "android_only";
    else if (a.count === 0 && i.count > 0) bias = "ios_only";
    return {
      theme,
      ios_count: i.count,
      android_count: a.count,
      ios_average: i.average_rating,
      android_average: a.average_rating,
      bias,
    };
  }).sort((a, b) => (b.ios_count + b.android_count) - (a.ios_count + a.android_count));

  // Version-specific issues
  const versionIssues = versionHotspots(reviews);

  return {
    ios: { count: ios.length, average_rating: avg(ios.map((r) => r.rating)) },
    android: { count: android.length, average_rating: avg(android.map((r) => r.rating)) },
    ios_top_complaints: iosTopComplaints,
    android_top_complaints: androidTopComplaints,
    ios_top_positive: iosTopPositive,
    android_top_positive: androidTopPositive,
    theme_deltas: themeDeltas,
    version_issues: versionIssues,
  };
}

export function versionHotspots(reviews) {
  const map = new Map();
  for (const r of reviews) {
    const key = `${r.platform}:${r.app_version}`;
    if (!map.has(key)) map.set(key, { platform: r.platform, version: r.app_version, count: 0, sum: 0, one_star: 0 });
    const e = map.get(key);
    e.count += 1;
    e.sum += r.rating;
    if (r.rating === 1) e.one_star += 1;
  }
  return [...map.values()]
    .map((e) => ({ ...e, average_rating: round1(e.sum / e.count) }))
    .sort((a, b) => a.average_rating - b.average_rating);
}

const STRATEGIC_WEIGHT = {
  "security and trust": 1.4,
  "fraud alerts": 1.4,
  "login and authentication": 1.3,
  "account balance accuracy": 1.3,
  "crashes and bugs": 1.25,
  "deposits": 1.2,
  "transfers": 1.2,
  "card controls": 1.15,
  "biometric login": 1.1,
  "customer support": 1.1,
  "app performance": 1.05,
  "notifications": 1.0,
  "transaction history": 1.0,
  "mobile check deposit": 1.0,
  "bill pay": 1.0,
  "credit score": 0.95,
  "budgeting tools": 0.9,
  "onboarding": 0.95,
  "dark mode": 0.7,
  "accessibility": 1.1,
};

export function prioritization(reviews) {
  const groups = groupByTheme(reviews);
  return groups.map((g) => {
    const themeReviews = reviews.filter((r) => r.theme === g.theme);
    const oneTwoStarShare = (g.one_star + g.two_star) / Math.max(g.count, 1);
    const avgValue = themeReviews.length
      ? themeReviews.reduce((s, r) => s + (r.customer_value || 5), 0) / themeReviews.length
      : 5;
    const severity = 5 - g.average_rating; // 0 to 4
    const strategic = STRATEGIC_WEIGHT[g.theme] ?? 1.0;

    // Blended priority score, 0–100ish
    const score = round1(
      Math.log2(g.count + 1) * 9 +
      severity * 12 +
      oneTwoStarShare * 30 +
      (avgValue / 10) * 15 +
      strategic * 8
    );

    return {
      theme: g.theme,
      priority_score: score,
      count: g.count,
      average_rating: g.average_rating,
      one_two_star_share: round1(oneTwoStarShare * 100),
      avg_customer_value: round1(avgValue),
      strategic_weight: strategic,
      ios_count: g.ios_count,
      android_count: g.android_count,
      representative_quote: g.representative_quote,
      suggested_next_action: g.suggested_next_action,
    };
  }).sort((a, b) => b.priority_score - a.priority_score);
}

export function searchReviews(reviews, q) {
  if (!q) return reviews;
  const needle = q.toLowerCase();
  return reviews.filter((r) =>
    r.title.toLowerCase().includes(needle) ||
    r.body.toLowerCase().includes(needle) ||
    r.reviewer_name.toLowerCase().includes(needle) ||
    r.theme.toLowerCase().includes(needle)
  );
}

export function filterReviews(reviews, filters = {}) {
  let out = reviews;
  if (filters.platform) out = out.filter((r) => r.platform === filters.platform);
  if (filters.rating !== undefined && filters.rating !== null && filters.rating !== "") {
    const target = Number(filters.rating);
    out = out.filter((r) => r.rating === target);
  }
  if (filters.sentiment) out = out.filter((r) => r.sentiment === filters.sentiment);
  if (filters.theme) out = out.filter((r) => r.theme === filters.theme);
  if (filters.app_version) out = out.filter((r) => r.app_version === filters.app_version);
  if (filters.customer_segment) out = out.filter((r) => r.customer_segment === filters.customer_segment);
  if (filters.status) out = out.filter((r) => r.status === filters.status);
  if (filters.priority) out = out.filter((r) => r.priority === filters.priority);
  if (filters.start_date) {
    const start = new Date(filters.start_date).getTime();
    out = out.filter((r) => new Date(r.review_date).getTime() >= start);
  }
  if (filters.end_date) {
    const end = new Date(filters.end_date).getTime();
    out = out.filter((r) => new Date(r.review_date).getTime() <= end);
  }
  if (filters.q) out = searchReviews(out, filters.q);
  return out;
}

export function sortReviews(reviews, sort = "newest") {
  const list = [...reviews];
  switch (sort) {
    case "oldest":
      return list.sort((a, b) => new Date(a.review_date) - new Date(b.review_date));
    case "highest_rating":
      return list.sort((a, b) => b.rating - a.rating || new Date(b.review_date) - new Date(a.review_date));
    case "lowest_rating":
      return list.sort((a, b) => a.rating - b.rating || new Date(b.review_date) - new Date(a.review_date));
    case "highest_value":
      return list.sort((a, b) => (b.customer_value || 0) - (a.customer_value || 0));
    case "newest":
    default:
      return list.sort((a, b) => new Date(b.review_date) - new Date(a.review_date));
  }
}

export function recentCriticalReviews(reviews, limit = 5) {
  return [...reviews]
    .filter((r) => r.rating <= 2)
    .sort((a, b) => new Date(b.review_date) - new Date(a.review_date))
    .slice(0, limit);
}
