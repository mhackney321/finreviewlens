// Tiny fetch wrapper for the backend REST API (proxied via Vite).

async function request(path, init = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(init.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status} ${res.statusText}: ${text || path}`);
  }
  return res.json();
}

export const api = {
  meta: () => request("/api/meta"),
  overview: () => request("/api/analytics/overview"),
  themes: () => request("/api/analytics/themes"),
  platform: () => request("/api/analytics/platform"),
  prioritization: () => request("/api/analytics/prioritization"),
  reviews: (params = {}) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined || v === null || v === "") continue;
      q.set(k, v);
    }
    return request(`/api/reviews?${q.toString()}`);
  },
  review: (id) => request(`/api/reviews/${id}`),
  updateReview: (id, patch) =>
    request(`/api/reviews/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
  insight: (type) => request(`/api/insights/${type}`),
};
