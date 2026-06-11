import React, { useEffect, useState } from "react";
import Overview from "./views/Overview.jsx";
import Inbox from "./views/Inbox.jsx";
import Themes from "./views/Themes.jsx";
import Platform from "./views/Platform.jsx";
import Prioritization from "./views/Prioritization.jsx";
import Insights from "./views/Insights.jsx";
import ReviewDrawer from "./components/ReviewDrawer.jsx";
import { api } from "./lib/api.js";

const NAV = [
  { id: "overview", label: "Overview", icon: "◉" },
  { id: "inbox", label: "Review Inbox", icon: "✉" },
  { id: "themes", label: "Themes", icon: "❖" },
  { id: "platform", label: "Platform Comparison", icon: "⊞" },
  { id: "prioritization", label: "Prioritization", icon: "▲" },
  { id: "insights", label: "Insights", icon: "✦" },
];

const PAGE_META = {
  overview: { title: "Overview", subtitle: "Mobile app review intelligence at a glance." },
  inbox: { title: "Review Inbox", subtitle: "Browse, search, filter, and triage individual reviews." },
  themes: { title: "Themes", subtitle: "How customers cluster around product areas." },
  platform: { title: "Platform Comparison", subtitle: "iOS vs Android — where they agree and where they don't." },
  prioritization: { title: "Prioritization", subtitle: "Themes ranked by priority score." },
  insights: { title: "Insights Generator", subtitle: "Deterministic summaries built from the local review dataset." },
};

export default function App() {
  const [tab, setTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [meta, setMeta] = useState(null);
  const [metaError, setMetaError] = useState(null);
  const [openReview, setOpenReview] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    api.meta().then(setMeta).catch((e) => setMetaError(e.message));
  }, []);

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (search.trim() && tab !== "inbox") setTab("inbox");
  }

  function handleUpdated() {
    setRefreshKey((k) => k + 1);
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">FR</div>
          <div>
            <div className="brand-name">FinReviewLens</div>
            <div className="brand-sub">Mobile App Review Intelligence</div>
          </div>
        </div>
        <nav className="nav">
          <div className="nav-section">Workspace</div>
          {NAV.map((n) => (
            <button key={n.id} className={`nav-item ${tab === n.id ? "active" : ""}`} onClick={() => setTab(n.id)}>
              <span className="nav-icon">{n.icon}</span>
              <span>{n.label}</span>
            </button>
          ))}
          <div className="nav-section" style={{ marginTop: 12 }}>Workspace info</div>
          <div style={{ padding: "8px 12px", color: "rgba(230,238,247,0.65)", fontSize: 12 }}>
            {meta ? (
              <>
                <div>{meta.total} reviews loaded</div>
                <div>{meta.themes.length} tracked themes</div>
              </>
            ) : (
              <div>Loading…</div>
            )}
          </div>
        </nav>
      </aside>

      <main className="main">
        <header className="topbar">
          <form className="search" onSubmit={handleSearchSubmit}>
            <input
              placeholder="Search reviews — try login, deposit, biometrics…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </form>
          <div className="right">
            <span className="pill"><span className="dot" /> Connected</span>
            <span>{meta ? `${meta.total} reviews` : ""}</span>
          </div>
        </header>

        <div className="content">
          <div className="page-header">
            <div>
              <h1 className="page-title">{PAGE_META[tab].title}</h1>
              <p className="page-subtitle">{PAGE_META[tab].subtitle}</p>
            </div>
          </div>

          {metaError && <div className="error-banner">Could not reach the backend ({metaError}). Make sure the backend is running on port 4000.</div>}

          {tab === "overview" && <Overview onOpenReview={setOpenReview} key={refreshKey} />}
          {tab === "inbox" && <Inbox meta={meta} search={search} onOpenReview={setOpenReview} refreshKey={refreshKey} />}
          {tab === "themes" && <Themes refreshKey={refreshKey} />}
          {tab === "platform" && <Platform key={refreshKey} />}
          {tab === "prioritization" && <Prioritization key={refreshKey} />}
          {tab === "insights" && <Insights />}
        </div>
      </main>

      {openReview && (
        <ReviewDrawer
          reviewId={openReview.id}
          meta={meta}
          onClose={() => setOpenReview(null)}
          onUpdated={handleUpdated}
        />
      )}
    </div>
  );
}
