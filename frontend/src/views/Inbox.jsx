import React, { useEffect, useMemo, useState } from "react";
import { api } from "../lib/api.js";
import ReviewRow from "../components/ReviewRow.jsx";

const initialFilters = {
  platform: "",
  rating: "",
  sentiment: "",
  theme: "",
  app_version: "",
  customer_segment: "",
  status: "",
  start_date: "",
  end_date: "",
  sort: "newest",
};

export default function Inbox({ meta, search, onOpenReview, refreshKey }) {
  const [filters, setFilters] = useState(initialFilters);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const params = useMemo(() => ({ ...filters, q: search || undefined }), [filters, search]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    api.reviews(params).then((d) => {
      if (alive) { setData(d); setLoading(false); }
    }).catch((e) => {
      if (alive) { setError(e.message); setLoading(false); }
    });
    return () => { alive = false; };
  }, [params, refreshKey]);

  function update(key, value) { setFilters((f) => ({ ...f, [key]: value })); }
  function reset() { setFilters(initialFilters); }

  return (
    <div>
      <div className="filters">
        <Filter label="Platform"><select value={filters.platform} onChange={(e) => update("platform", e.target.value)}>
          <option value="">All</option>{(meta?.platforms || []).map((p) => <option key={p} value={p}>{p}</option>)}
        </select></Filter>
        <Filter label="Rating"><select value={filters.rating} onChange={(e) => update("rating", e.target.value)}>
          <option value="">All</option>{[1,2,3,4,5].map((r) => <option key={r} value={r}>{r}★</option>)}
        </select></Filter>
        <Filter label="Sentiment"><select value={filters.sentiment} onChange={(e) => update("sentiment", e.target.value)}>
          <option value="">All</option>{(meta?.sentiments || []).map((s) => <option key={s} value={s}>{s}</option>)}
        </select></Filter>
        <Filter label="Theme"><select value={filters.theme} onChange={(e) => update("theme", e.target.value)}>
          <option value="">All</option>{(meta?.themes || []).map((t) => <option key={t} value={t}>{t}</option>)}
        </select></Filter>
        <Filter label="App version"><select value={filters.app_version} onChange={(e) => update("app_version", e.target.value)}>
          <option value="">All</option>{(meta?.app_versions || []).map((v) => <option key={v} value={v}>{v}</option>)}
        </select></Filter>
        <Filter label="Segment"><select value={filters.customer_segment} onChange={(e) => update("customer_segment", e.target.value)}>
          <option value="">All</option>{(meta?.customer_segments || []).map((s) => <option key={s} value={s}>{s}</option>)}
        </select></Filter>
        <Filter label="Status"><select value={filters.status} onChange={(e) => update("status", e.target.value)}>
          <option value="">All</option>{(meta?.statuses || []).map((s) => <option key={s} value={s}>{s}</option>)}
        </select></Filter>
        <Filter label="From"><input type="date" value={filters.start_date} onChange={(e) => update("start_date", e.target.value)} /></Filter>
        <Filter label="To"><input type="date" value={filters.end_date} onChange={(e) => update("end_date", e.target.value)} /></Filter>
        <Filter label="Sort"><select value={filters.sort} onChange={(e) => update("sort", e.target.value)}>
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="highest_rating">Highest rating</option>
          <option value="lowest_rating">Lowest rating</option>
          <option value="highest_value">Highest customer value</option>
        </select></Filter>
        <div className="filter-actions"><button className="ghost" onClick={reset}>Reset</button></div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ color: "var(--text-muted)", fontSize: 13 }}>
          {data ? `${data.items.length} of ${data.total} reviews` : loading ? "Loading..." : ""}
        </div>
      </div>

      {loading && !data && <div className="loading">Loading reviews...</div>}

      {data && data.items.length === 0 && (
        <div className="empty">
          <div className="title">No reviews match your filters</div>
          Try clearing filters or broadening the date range.
        </div>
      )}

      <div className="review-list">
        {data?.items.map((r) => <ReviewRow key={r.id} review={r} onOpen={onOpenReview} />)}
      </div>
    </div>
  );
}

function Filter({ label, children }) {
  return (
    <div className="filter">
      <label>{label}</label>
      {children}
    </div>
  );
}
