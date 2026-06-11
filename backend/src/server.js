/**
 * FinReviewLens REST backend.
 * Thin Express wrapper around the shared review store and analytics library.
 */

import express from "express";
import cors from "cors";
import {
  getReviews,
  getReview,
  updateReview,
  VALID_STATUSES,
  VALID_PRIORITIES,
  VALID_THEMES,
} from "../../lib/store.js";
import {
  ratingSummary,
  reviewVolumeOverTime,
  topThemes,
  platformComparison,
  prioritization,
  groupByTheme,
  filterReviews,
  sortReviews,
  recentCriticalReviews,
} from "../../lib/analytics.js";
import {
  weeklySummary,
  painPointsBrief,
  platformBrief,
  oneStarRootCause,
  roadmapRecommendations,
  executiveSummary,
} from "../../lib/insights.js";

const PORT = Number(process.env.PORT || 4000);
const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", reviews: getReviews().length });
});

app.get("/api/meta", (_req, res) => {
  const reviews = getReviews();
  res.json({
    total: reviews.length,
    statuses: VALID_STATUSES,
    priorities: VALID_PRIORITIES,
    themes: VALID_THEMES,
    platforms: ["iOS", "Android"],
    sentiments: ["positive", "neutral", "negative", "mixed"],
    app_versions: [...new Set(reviews.map((r) => r.app_version))].sort(),
    customer_segments: [...new Set(reviews.map((r) => r.customer_segment))].sort(),
  });
});

app.get("/api/reviews", (req, res) => {
  const reviews = getReviews();
  const filtered = filterReviews(reviews, {
    platform: req.query.platform,
    rating: req.query.rating,
    sentiment: req.query.sentiment,
    theme: req.query.theme,
    app_version: req.query.app_version,
    customer_segment: req.query.customer_segment,
    status: req.query.status,
    priority: req.query.priority,
    start_date: req.query.start_date,
    end_date: req.query.end_date,
    q: req.query.q,
  });
  const sorted = sortReviews(filtered, req.query.sort || "newest");
  const limit = Math.min(Number(req.query.limit) || sorted.length, sorted.length);
  res.json({ total: filtered.length, items: sorted.slice(0, limit) });
});

app.get("/api/reviews/:id", (req, res) => {
  const review = getReview(req.params.id);
  if (!review) return res.status(404).json({ error: "Review not found" });
  res.json(review);
});

app.patch("/api/reviews/:id", (req, res) => {
  try {
    const { status, priority, theme } = req.body || {};
    const updated = updateReview(req.params.id, { status, priority, theme });
    if (!updated) return res.status(404).json({ error: "Review not found" });
    res.json(updated);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.get("/api/analytics/overview", (_req, res) => {
  const reviews = getReviews();
  res.json({
    rating_summary: ratingSummary(reviews),
    volume_over_time: reviewVolumeOverTime(reviews),
    top_complaints: topThemes(reviews, { positive: false, limit: 5 }),
    top_positive: topThemes(reviews, { positive: true, limit: 5 }),
    recent_critical: recentCriticalReviews(reviews, 6),
  });
});

app.get("/api/analytics/themes", (_req, res) => {
  res.json({ themes: groupByTheme(getReviews()).sort((a, b) => b.count - a.count) });
});

app.get("/api/analytics/platform", (_req, res) => {
  res.json(platformComparison(getReviews()));
});

app.get("/api/analytics/prioritization", (_req, res) => {
  res.json({ items: prioritization(getReviews()) });
});

app.get("/api/insights/:type", (req, res) => {
  const reviews = getReviews();
  let body;
  switch (req.params.type) {
    case "weekly_summary": body = weeklySummary(reviews); break;
    case "pain_points": body = painPointsBrief(reviews, 5); break;
    case "platform_brief": body = platformBrief(reviews); break;
    case "one_star_root_cause": body = oneStarRootCause(reviews); break;
    case "roadmap": body = roadmapRecommendations(reviews); break;
    case "executive": body = executiveSummary(reviews); break;
    default: return res.status(404).json({ error: `Unknown insight type: ${req.params.type}` });
  }
  res.json({ type: req.params.type, generated_at: new Date().toISOString(), markdown: body });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message });
});

app.listen(PORT, () => {
  console.log(`FinReviewLens backend listening on http://localhost:${PORT}`);
});
