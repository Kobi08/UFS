import { useCallback, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../contexts/AuthContext.js";
import { useRequest } from "../hooks/useRequest.js";
import { fetchAssets } from "../services/assetsApi.js";
import {
  PageHeader,
  PreviewNotice,
  EmptyState,
} from "../components/PremiumUI.jsx";
import { Loading, ErrorNotice } from "../components/States.jsx";
export function LiveDashboard() {
  const { user } = useAuth();
  return (
    <main className="uc-main-page">
      <PageHeader
        title={`Welcome, ${user.name}.`}
        subtitle={user.activeOrganization.name}
      />
      <PreviewNotice />
      <section className="uc-dashboard-hero">
        <div className="uc-dashboard-hero-copy">
          <span className="uc-eyebrow">YOUR AUTHENTICATED WORKSPACE</span>
          <h2>
            Everything in place.
            <br />
            Ready to connect.
          </h2>
          <p>
            Your session was verified by /auth/me. Inventory, booking and repair
            statistics are unavailable until their backend capabilities are
            implemented.
          </p>
          <Link className="uc-action uc-action-primary" to="/assets">
            Check asset API
          </Link>
        </div>
      </section>
      <section className="uc-panel">
        <h3>Integration status</h3>
        <p>
          Authentication is source-wired. The current asset endpoint is a
          placeholder with incomplete Bearer integration. Other workflows are
          explicitly disabled in live mode.
        </p>
      </section>
    </main>
  );
}
export function LiveAssets() {
  const { request } = useAuth();
  const [page, setPage] = useState(1);
  const loader = useCallback(
    (signal) => fetchAssets(request, { page, limit: 10, signal }),
    [request, page],
  );
  const { data, error, loading, slow, retry } = useRequest(loader);
  return (
    <main className="uc-main-page">
      <PageHeader title="Your resource directory." />
      <PreviewNotice />
      <p className="uc-wf-hint">
        Verified main a6fc626 returns a placeholder and does not decode Bearer
        tokens on this route. Search and mutation controls will be enabled only
        after a real inventory contract is confirmed.
      </p>
      {loading ? (
        <Loading slow={slow} />
      ) : error ? (
        <ErrorNotice error={error} retry={retry} />
      ) : (
        <section className="uc-panel">
          {data?.data.length ? (
            <>
              <p>
                API records received. A production asset-detail schema has not
                yet been verified.
              </p>
              <ul>
                {data.data.map((a, i) => (
                  <li key={a.id || i}>
                    {String(a.name || a.id || "Unnamed server record")}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <EmptyState
              title="The server returned no assets"
              body="This is the actual API result; no demo fallback is used."
            />
          )}
          <div className="uc-flex-actions">
            <button
              className="uc-action"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <span>Page {page}</span>
            <button
              className="uc-action"
              disabled={!data?.meta?.totalPages || page >= data.meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
            <button className="uc-action" onClick={retry}>
              Refresh
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
