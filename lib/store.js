/**
 * Lightweight JSON-backed store for mobile app reviews.
 * Single source of truth for both the REST backend and the MCP server.
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const DATA_PATH = resolve(__dirname, "..", "data", "mobile-reviews.json");

let cache = null;

export function loadAll() {
  if (cache) return cache;
  if (!existsSync(DATA_PATH)) {
    throw new Error(
      `Review dataset not found at ${DATA_PATH}. Run \`npm run seed\` from the project root.`
    );
  }
  const raw = readFileSync(DATA_PATH, "utf8");
  cache = JSON.parse(raw);
  return cache;
}

export function getReviews() {
  return loadAll().reviews;
}

export function getReview(id) {
  return getReviews().find((r) => r.id === id) || null;
}

export function persist() {
  if (!cache) return;
  writeFileSync(DATA_PATH, JSON.stringify(cache, null, 2));
}

export const VALID_STATUSES = ["new", "reviewed", "planned", "in_progress", "shipped", "declined"];
export const VALID_PRIORITIES = ["low", "medium", "high", "critical"];
export const VALID_THEMES = [
  "login and authentication",
  "account balance accuracy",
  "transaction history",
  "deposits",
  "transfers",
  "bill pay",
  "card controls",
  "fraud alerts",
  "notifications",
  "budgeting tools",
  "credit score",
  "customer support",
  "app performance",
  "crashes and bugs",
  "biometric login",
  "mobile check deposit",
  "dark mode",
  "accessibility",
  "onboarding",
  "security and trust",
];

export function updateReview(id, patch) {
  const reviews = getReviews();
  const idx = reviews.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  if (patch.status !== undefined) {
    if (!VALID_STATUSES.includes(patch.status)) {
      throw new Error(`Invalid status. Allowed: ${VALID_STATUSES.join(", ")}`);
    }
    reviews[idx].status = patch.status;
  }
  if (patch.priority !== undefined) {
    if (!VALID_PRIORITIES.includes(patch.priority)) {
      throw new Error(`Invalid priority. Allowed: ${VALID_PRIORITIES.join(", ")}`);
    }
    reviews[idx].priority = patch.priority;
  }
  if (patch.theme !== undefined) {
    if (!VALID_THEMES.includes(patch.theme)) {
      throw new Error(`Invalid theme. Allowed: ${VALID_THEMES.join(", ")}`);
    }
    reviews[idx].theme = patch.theme;
  }
  persist();
  return reviews[idx];
}
