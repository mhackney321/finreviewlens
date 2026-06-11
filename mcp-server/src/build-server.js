/**
 * Tool registration shared by both the stdio and streamable-HTTP entrypoints.
 * Returns a fresh, ready-to-connect McpServer instance.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  getReviews,
  getReview,
  updateReview,
  VALID_STATUSES,
  VALID_PRIORITIES,
  VALID_THEMES,
} from "../../lib/store.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const WIDGET_DIR = resolve(__dirname, "..", "widgets");

// Eagerly load widget HTML once per server instance. Widgets are static files,
// shipped alongside the server, so this avoids any per-request disk I/O.
const WIDGETS = {
  "rating-summary": readFileSync(resolve(WIDGET_DIR, "rating-summary.html"), "utf8"),
  "platform-comparison": readFileSync(resolve(WIDGET_DIR, "platform-comparison.html"), "utf8"),
  "top-themes": readFileSync(resolve(WIDGET_DIR, "top-themes.html"), "utf8"),
  "prioritization": readFileSync(resolve(WIDGET_DIR, "prioritization.html"), "utf8"),
};

const WIDGET_TITLES = {
  "rating-summary": "Rating summary",
  "platform-comparison": "Platform comparison",
  "top-themes": "Top themes",
  "prioritization": "Ranked priorities",
};
import {
  ratingSummary,
  reviewVolumeOverTime,
  topThemes,
  platformComparison,
  prioritization,
  groupByTheme,
  filterReviews,
  sortReviews,
  searchReviews,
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

const PLATFORM = z.enum(["iOS", "Android"]);
const SENTIMENT = z.enum(["positive", "neutral", "negative", "mixed"]);
const SORT = z.enum(["newest", "oldest", "highest_rating", "lowest_rating", "highest_value"]);

function ok(data, summary) {
  const text = summary ?? JSON.stringify(data, null, 2);
  return { content: [{ type: "text", text }], structuredContent: data };
}

function fail(message) {
  return { isError: true, content: [{ type: "text", text: `Error: ${message}` }] };
}

export function buildServer() {
  const server = new McpServer({
    name: "finreviewlens",
    version: "1.0.5",
    title: "FinReviewLens",
  });

  // ----- ChatGPT Apps SDK widgets -----
  // Each widget is a self-contained HTML+CSS+JS bundle exposed as an MCP
  // resource at ui://widget/<name>.html. Tools opt-in to widget rendering by
  // setting `_meta["openai/outputTemplate"]` to the matching URI.
  for (const [name, html] of Object.entries(WIDGETS)) {
    const uri = `ui://widget/${name}.html`;
    server.registerResource(
      `widget-${name}`,
      uri,
      {
        title: WIDGET_TITLES[name] || name,
        mimeType: "text/html+skybridge",
        description: `Inline HTML widget for the ${WIDGET_TITLES[name]} tool result.`,
      },
      async () => ({
        contents: [
          {
            uri,
            mimeType: "text/html+skybridge",
            text: html,
          },
        ],
      })
    );
  }

  // ----- Read-only tools -----

  server.registerTool(
    "list_reviews",
    {
      description: "List mobile app reviews with optional pagination and sort. Returns reviewer name, platform, version, rating, date, sentiment, theme, and status.",
      inputSchema: {
        limit: z.number().int().min(1).max(200).default(25).describe("Maximum number of reviews to return (default 25)."),
        offset: z.number().int().min(0).default(0).describe("Number of reviews to skip from the start of the sorted list."),
        sort: SORT.default("newest").describe("Ordering of the result list."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ limit, offset, sort }) => {
      const sorted = sortReviews(getReviews(), sort);
      const items = sorted.slice(offset, offset + limit);
      const data = { total: sorted.length, offset, limit, items };
      return ok(data, `Returned ${items.length} of ${sorted.length} reviews (sort=${sort}).`);
    }
  );

  server.registerTool(
    "get_review",
    {
      description: "Fetch a single review by ID, including suggested product interpretation and business impact.",
      inputSchema: { id: z.string().regex(/^rev_\d+$/).describe("Review ID, for example rev_0001.") },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ id }) => {
      const review = getReview(id);
      if (!review) return fail(`Review ${id} not found.`);
      return ok(review);
    }
  );

  server.registerTool(
    "search_reviews",
    {
      description: "Full-text search across review titles, bodies, reviewer names, and themes.",
      inputSchema: { query: z.string().min(1), limit: z.number().int().min(1).max(100).default(20) },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ query, limit }) => {
      const matches = searchReviews(getReviews(), query);
      return ok({ query, total: matches.length, items: matches.slice(0, limit) });
    }
  );

  server.registerTool(
    "filter_reviews",
    {
      description: "Filter reviews by any combination of platform, rating, sentiment, theme, app version, segment, status, priority, and date range.",
      inputSchema: {
        platform: PLATFORM.optional(),
        rating: z.number().int().min(1).max(5).optional(),
        sentiment: SENTIMENT.optional(),
        theme: z.enum(VALID_THEMES).optional(),
        app_version: z.string().optional(),
        customer_segment: z.string().optional(),
        status: z.enum(VALID_STATUSES).optional(),
        priority: z.enum(VALID_PRIORITIES).optional(),
        start_date: z.string().optional(),
        end_date: z.string().optional(),
        sort: SORT.default("newest"),
        limit: z.number().int().min(1).max(200).default(50),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (filters) => {
      const { sort, limit, ...rest } = filters;
      const filtered = filterReviews(getReviews(), rest);
      const sorted = sortReviews(filtered, sort);
      return ok({ total: filtered.length, items: sorted.slice(0, limit) });
    }
  );

  server.registerTool(
    "get_rating_summary",
    {
      description: "Overall rating summary: total reviews, overall average, iOS and Android averages, and 1-5 star distribution. Optionally filter to a single platform and/or rating. Renders as a visual rating-summary widget with interactive filters.",
      inputSchema: {
        platform: PLATFORM.optional().describe("Limit the summary to iOS or Android."),
        rating: z.number().int().min(1).max(5).optional().describe("Limit the summary to a single 1-5 star rating."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: {
        "openai/outputTemplate": "ui://widget/rating-summary.html",
        "openai/widgetAccessible": true,
        "openai/toolInvocation/invoking": "Pulling overall rating summary…",
        "openai/toolInvocation/invoked": "Rating summary",
      },
    },
    async ({ platform, rating }) => {
      let reviews = getReviews();
      if (platform) reviews = reviews.filter((r) => r.platform === platform);
      if (rating !== undefined) reviews = reviews.filter((r) => r.rating === rating);
      return ok({
        ...ratingSummary(reviews),
        volume_over_time: reviewVolumeOverTime(reviews),
        recent_critical: recentCriticalReviews(reviews, 5),
        applied_filters: {
          platform: platform || null,
          rating: rating ?? null,
        },
      });
    }
  );

  server.registerTool(
    "get_platform_comparison",
    {
      description: "Compare iOS vs Android: review counts, average ratings, top complaints, top positives, theme deltas, and version hotspots. Renders as a visual platform-comparison widget.",
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: {
        "openai/outputTemplate": "ui://widget/platform-comparison.html",
        "openai/widgetAccessible": true,
        "openai/toolInvocation/invoking": "Comparing iOS and Android…",
        "openai/toolInvocation/invoked": "Platform comparison",
      },
    },
    async () => ok(platformComparison(getReviews()))
  );

  server.registerTool(
    "get_top_themes",
    {
      description: "Return the top complaint or top positive themes from the dataset, optionally limited to a single platform. Renders as a visual top-themes widget with interactive filters.",
      inputSchema: {
        kind: z.enum(["complaints", "positive"]).default("complaints"),
        limit: z.number().int().min(1).max(20).default(5),
        platform: PLATFORM.optional().describe("Limit the analysis to iOS or Android."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: {
        "openai/outputTemplate": "ui://widget/top-themes.html",
        "openai/widgetAccessible": true,
        "openai/toolInvocation/invoking": "Surfacing top themes…",
        "openai/toolInvocation/invoked": "Top themes",
      },
    },
    async ({ kind, limit, platform }) => {
      let reviews = getReviews();
      if (platform) reviews = reviews.filter((r) => r.platform === platform);
      return ok({
        kind,
        applied_filters: { platform: platform || null },
        items: topThemes(reviews, { positive: kind === "positive", limit }),
      });
    }
  );

  server.registerTool(
    "get_theme_details",
    {
      description: "Drill into a single theme: count, average rating, platform split, representative quote, and suggested next action.",
      inputSchema: { theme: z.enum(VALID_THEMES) },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ theme }) => {
      const groups = groupByTheme(getReviews());
      const found = groups.find((g) => g.theme === theme);
      if (!found) return fail(`Theme ${theme} has no reviews.`);
      return ok(found);
    }
  );

  server.registerTool(
    "get_low_rating_reviews",
    {
      description: "Return recent reviews at or below a rating threshold, sorted newest first.",
      inputSchema: {
        max_rating: z.number().int().min(1).max(5).default(2),
        limit: z.number().int().min(1).max(100).default(20),
        platform: PLATFORM.optional(),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ max_rating, limit, platform }) => {
      let reviews = getReviews().filter((r) => r.rating <= max_rating);
      if (platform) reviews = reviews.filter((r) => r.platform === platform);
      reviews.sort((a, b) => new Date(b.review_date) - new Date(a.review_date));
      return ok({ max_rating, total: reviews.length, items: reviews.slice(0, limit) });
    }
  );

  server.registerTool(
    "get_prioritization",
    {
      description: "Themes ranked by priority score, blending volume, severity, customer value, and strategic weight. Optionally limit to a single platform. Renders as a visual ranked priorities widget with interactive filters.",
      inputSchema: {
        limit: z.number().int().min(1).max(20).default(10),
        platform: PLATFORM.optional().describe("Limit the ranking to iOS or Android."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: {
        "openai/outputTemplate": "ui://widget/prioritization.html",
        "openai/widgetAccessible": true,
        "openai/toolInvocation/invoking": "Ranking priorities…",
        "openai/toolInvocation/invoked": "Ranked priorities",
      },
    },
    async ({ limit, platform }) => {
      let reviews = getReviews();
      if (platform) reviews = reviews.filter((r) => r.platform === platform);
      return ok({
        applied_filters: { platform: platform || null },
        items: prioritization(reviews).slice(0, limit),
      });
    }
  );

  // ----- Mutating tools -----

  server.registerTool(
    "update_review_status",
    {
      description: "Update the workflow status of a review.",
      inputSchema: { id: z.string().regex(/^rev_\d+$/), status: z.enum(VALID_STATUSES) },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ id, status }) => {
      try {
        const updated = updateReview(id, { status });
        if (!updated) return fail(`Review ${id} not found.`);
        return ok(updated, `Updated ${id} status to ${status}.`);
      } catch (e) { return fail(e.message); }
    }
  );

  server.registerTool(
    "update_review_priority",
    {
      description: "Update the triage priority of a review (low | medium | high | critical).",
      inputSchema: { id: z.string().regex(/^rev_\d+$/), priority: z.enum(VALID_PRIORITIES) },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ id, priority }) => {
      try {
        const updated = updateReview(id, { priority });
        if (!updated) return fail(`Review ${id} not found.`);
        return ok(updated, `Updated ${id} priority to ${priority}.`);
      } catch (e) { return fail(e.message); }
    }
  );

  server.registerTool(
    "update_review_theme",
    {
      description: "Reassign a review to a different theme.",
      inputSchema: { id: z.string().regex(/^rev_\d+$/), theme: z.enum(VALID_THEMES) },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ id, theme }) => {
      try {
        const updated = updateReview(id, { theme });
        if (!updated) return fail(`Review ${id} not found.`);
        return ok(updated, `Updated ${id} theme to ${theme}.`);
      } catch (e) { return fail(e.message); }
    }
  );

  // ----- Insight generators -----

  function markdownTool(name, description, fn, schema = {}) {
    server.registerTool(
      name,
      { description, inputSchema: schema, annotations: { readOnlyHint: true, openWorldHint: false } },
      async (args) => {
        const md = fn(getReviews(), args);
        return { content: [{ type: "text", text: md }], structuredContent: { markdown: md } };
      }
    );
  }

  markdownTool(
    "generate_weekly_summary",
    "Generate a deterministic weekly app review summary in Markdown.",
    (reviews) => weeklySummary(reviews)
  );
  markdownTool(
    "generate_pain_points_brief",
    "Markdown brief of the top mobile app pain points based on priority score.",
    (reviews, args) => painPointsBrief(reviews, args?.limit ?? 5),
    { limit: z.number().int().min(1).max(10).default(5) }
  );
  markdownTool(
    "generate_platform_brief",
    "Markdown brief comparing iOS and Android performance, top complaints, and version hotspots.",
    (reviews) => platformBrief(reviews)
  );
  markdownTool(
    "generate_one_star_root_cause",
    "Root-cause summary for 1-star reviews, grouped by theme with platform splits and sample quotes.",
    (reviews) => oneStarRootCause(reviews)
  );
  markdownTool(
    "generate_roadmap_recommendations",
    "Ordered roadmap recommendation list driven by the prioritization model.",
    (reviews) => roadmapRecommendations(reviews)
  );
  markdownTool(
    "generate_executive_summary",
    "One-page executive summary for product leadership.",
    (reviews) => executiveSummary(reviews)
  );

  return server;
}
