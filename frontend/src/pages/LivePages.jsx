import { useCallback, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../contexts/AuthContext.js";
import { useRequest } from "../hooks/useRequest.js";
import { fetchAssets } from "../services/assetsApi.js";
import {
  PageHeader, PreviewNotice, EmptyState, StatusBadge
} from "../components/PremiumUI.jsx";
import { Loading, ErrorNotice } from "../components/States.jsx";

export function LiveDashboard() {
  const { user } = useAuth();
  return (
    <main className="uc-main-page">
      <PageHeader title={"Welcome, " + user.name + "."} subtitle={user.activeOrganization.name} />
      <PreviewNotice />
      <section className="uc-dashboard-hero">
        <div className="uc-dashboard-hero-copy">
          <span className="uc-eyebrow">YOUR AUTHENTICATED WORKSPACE</span>
          <h2>Everything in place.<br />Everyone in sync.</h2>
          <p>Your identity is verified through PostgreSQL. Asset inventory is loaded
            from the API. Booking and maintenance are still demo-only workflows.</p>
          <Link className="uc-action uc-action-primary" to="/assets">Open live asset directory</Link>
        </div>
      </section>
    </main>
  );
}

export function LiveAssets() {
  const { user, request } = useAuth();
  const [page, setPage] = useState(1);
  const [draftSearch, setDraftSearch] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const load = useCallback(signal => fetchAssets(request, {
    page, limit: 10, search, status, signal
  }), [request, page, search, status]);
  const { data, error, loading, slow, retry } = useRequest(load);
  const canCreate = ["ASSET_MANAGER", "ADMINISTRATOR"].includes(user.activeOrganization.role);
  return (
    <main className="uc-main-page">
      <PageHeader title="Your resource directory." subtitle="Live · Organization-scoped PostgreSQL records"
        action={canCreate ? <Link className="uc-action uc-action-primary" to="/assets/new">
          + Register asset
        </Link> : null} />
      <PreviewNotice />
      <section className="uc-panel">
        <form onSubmit={event => {
          event.preventDefault(); setPage(1); setSearch(draftSearch.trim());
        }} style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}>
          <label>Search assets{" "}
            <input className="uc-input" value={draftSearch}
              onChange={e => setDraftSearch(e.target.value)}
              placeholder="Name or asset code" maxLength={100} />
          </label>
          <label>Status{" "}
            <select className="uc-input" value={status}
              onChange={e => { setPage(1); setStatus(e.target.value); }}>
              <option value="">All statuses</option>
              {["OPERATIONAL", "UNAVAILABLE", "UNDER_MAINTENANCE", "RETIRED"]
                .map(s => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}
            </select>
          </label>
          <button className="uc-action" type="submit">Search</button>
        </form>
      </section>
      {loading ? <Loading slow={slow} /> : error ? <ErrorNotice error={error} retry={retry} /> : (
        <section className="uc-panel">
          <p className="uc-wf-hint">{data.meta.total} asset(s) in your organization.</p>
          {data.data.length ? (
            <div style={{ display: "grid", gap: ".65rem" }}>
              {data.data.map(a => (
                <Link to={"/assets/" + a.id} key={a.id} className="uc-action"
                  style={{ display: "flex", justifyContent: "space-between", gap: "1rem", alignItems: "center" }}>
                  <span><strong>{a.name}</strong> · {a.assetCode}<br />
                    <small>{a.category?.name || "—"} · {a.location?.name || "—"}</small></span>
                  <StatusBadge status={a.operationalStatus} />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="No matching assets"
              body="This is the real database result; no demo records are inserted into live mode." />
          )}
          <div className="uc-flex-actions">
            <button className="uc-action" disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page} of {Math.max(1, data.meta.totalPages)}</span>
            <button className="uc-action"
              disabled={page >= data.meta.totalPages}
              onClick={() => setPage(p => p + 1)}>Next</button>
            <button className="uc-action" onClick={retry}>Refresh</button>
          </div>
        </section>
      )}
    </main>
  );
}
