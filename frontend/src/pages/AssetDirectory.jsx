import { useWorkspace, canManage } from "../demo/WorkspaceState.js";
import { useCallback, useEffect, useMemo, useState } from "react";
import { isDemo } from "../app/config.js";
import { useAuth } from "../contexts/AuthContext.js";
import { useRequest } from "../hooks/useRequest.js";
import { fetchAssets, fetchAssetOptions } from "../services/assetsApi.js";
import { Link } from "react-router";
import { titleCase } from "../utils/format.js";
import UiIcon from "../components/UiIcon.jsx";
import {
  PageHeader,
  PreviewNotice,
  StatusBadge,
  EmptyState,
  AssetArtwork,
} from "../components/PremiumUI.jsx";
import { ErrorNotice, Loading } from "../components/States.jsx";
import "./AssetDirectory.css";

function AssetCard({ asset, index, stack }) {
  return (
    <article
      className={"uc-resource-card" + (stack ? " uc-stacked-card" : "")}
      style={{ "--stack-index": index }}
    >
      <AssetArtwork asset={asset} />
      <div className="uc-resource-body">
        <div className="uc-resource-meta">
          <span className="uc-asset-code">{asset.assetCode}</span>
          <StatusBadge status={asset.operationalStatus} />
        </div>
        <h3>
          <Link to={"/assets/" + encodeURIComponent(asset.id)}>
            {asset.name}
          </Link>
        </h3>
        <p>
          {asset.location} · {titleCase(asset.category)}
        </p>
        <div className="uc-resource-actions">
          <Link
            className="uc-action"
            to={"/assets/" + encodeURIComponent(asset.id)}
          >
            View asset <UiIcon name="arrow" size={16} />
          </Link>
          {isDemo ? (
          <Link
            className={
              "uc-action uc-action-primary" +
              (asset.operationalStatus !== "OPERATIONAL"
                ? " uc-action-disabled"
                : "")
            }
            to={
              asset.operationalStatus === "OPERATIONAL"
                ? `/availability?asset=${encodeURIComponent(asset.id)}`
                : "#"
            }
            aria-disabled={asset.operationalStatus !== "OPERATIONAL"}
            onClick={
              asset.operationalStatus === "OPERATIONAL"
                ? undefined
                : (e) => e.preventDefault()
            }
          >
            Book a time
          </Link>
          ) : (
            <span
              className="uc-action uc-action-primary uc-action-disabled"
              aria-disabled="true"
              title="Booking becomes available after its live API is integrated."
            >
              Book a time
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
export default function AssetDirectory() {
  const { assets: demoAssets, role } = useWorkspace();
  const { request } = useAuth();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [view, setView] = useState("grid");
  const [limit, setLimit] = useState(6);
  const [page, setPage] = useState(1);
  // Live reads use the same presentation, filter controls and card layout as
  // the original UniCore directory. Demo mode never calls real API endpoints.
  const [remoteSearch, setRemoteSearch] = useState("");
  useEffect(() => {
    if (isDemo) return undefined;
    const timer = setTimeout(() => setRemoteSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const listLoader = useCallback(
    (signal) => isDemo
      ? Promise.resolve(null)
      : fetchAssets(request, {
          page, limit, search: remoteSearch, status,
          categoryId: category, locationId: location, signal
        }),
    [request, page, limit, remoteSearch, status, category, location],
  );
  const optionsLoader = useCallback(
    (signal) => isDemo ? Promise.resolve(null) : fetchAssetOptions(request, signal),
    [request],
  );
  const { data: pageData, error, loading, slow, retry } = useRequest(listLoader);
  const { data: options, error: optionsError, retry: retryOptions } = useRequest(optionsLoader);
  const liveAssets = useMemo(
    () => (pageData?.data || []).map((asset) => ({
      ...asset,
      category: asset.category?.name || "Uncategorized",
      location: asset.location?.name || "Unassigned",
    })),
    [pageData],
  );
  const categories = useMemo(
    () => isDemo
      ? [...new Set(demoAssets.map((a) => a.category))].sort()
      : (options?.categories || []),
    [demoAssets, options],
  );
  const locations = useMemo(
    () => isDemo
      ? [...new Set(demoAssets.map((a) => a.location))].sort()
      : (options?.locations || []),
    [demoAssets, options],
  );
  const filtered = useMemo(
    () => isDemo
      ? demoAssets.filter((a) =>
          (a.name + " " + a.assetCode)
            .toLowerCase().includes(search.trim().toLowerCase()) &&
          (!status || a.operationalStatus === status) &&
          (!category || a.category === category) &&
          (!location || a.location === location)
        )
      : liveAssets,
    [demoAssets, liveAssets, search, status, category, location],
  );
  const total = isDemo ? filtered.length : (pageData?.meta?.total ?? 0);
  const pages = Math.max(1, isDemo
    ? Math.ceil(filtered.length / limit)
    : (pageData?.meta?.totalPages ?? 1));
  const safePage = Math.min(page, pages);
  const visible = isDemo
    ? filtered.slice((safePage - 1) * limit, safePage * limit)
    : filtered;
  const hasFilters = Boolean(search || status || category || location);
  function resetFilters() {
    setSearch("");
    setStatus("");
    setCategory("");
    setLocation("");
    setPage(1);
  }
  return (
    <main className="uc-main-page uc-directory-page">
      <PageHeader
        title="A place for every resource."
        subtitle={isDemo
          ? "Discover, book and care for the equipment your team relies on."
          : "Discover and manage the equipment your team relies on."}
        action={
          canManage(role) ? (
            <Link className="uc-action uc-action-primary" to="/assets/new">
              <UiIcon name="plus" size={17} /> Add asset
            </Link>
          ) : null
        }
      />
      <PreviewNotice />
      <section className="uc-directory-filters" aria-label="Asset filters">
        <label className="uc-filter-search">
          <UiIcon name="search" size={19} />
          <span className="uc-visually-hidden">Search assets</span>
          <input
            type="search"
            placeholder="Search resources by name or code"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          <span className="uc-visually-hidden">Operational status</span>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            {["OPERATIONAL", "UNAVAILABLE", "UNDER_MAINTENANCE", "RETIRED"].map(
              (s) => (
                <option value={s} key={s}>
                  {titleCase(s)}
                </option>
              ),
            )}
          </select>
        </label>
        <label>
          <span className="uc-visually-hidden">Category</span>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={typeof c === "string" ? c : c.id}
                value={typeof c === "string" ? c : c.id}>
                {typeof c === "string" ? c : c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="uc-visually-hidden">Location</span>
          <select
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All locations</option>
            {locations.map((l) => (
              <option key={typeof l === "string" ? l : l.id}
                value={typeof l === "string" ? l : l.id}>
                {typeof l === "string" ? l : l.name}
              </option>
            ))}
          </select>
        </label>
        <div
          className="uc-switch-view"
          role="group"
          aria-label="Directory view"
        >
          {["grid", "table", "stack"].map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
            >
              {titleCase(v)}
            </button>
          ))}
        </div>
      </section>
      {hasFilters && (
        <button
          type="button"
          className="uc-clear-filters"
          onClick={resetFilters}
        >
          Clear filters ×
        </button>
      )}
      {!isDemo && optionsError && (
        <ErrorNotice error={optionsError} retry={retryOptions} />
      )}
      {!isDemo && loading ? (
        <Loading slow={slow} />
      ) : !isDemo && error ? (
        <ErrorNotice error={error} retry={retry} />
      ) : visible.length === 0 ? (
        <EmptyState
          title={
            hasFilters ? "No resources found" : "No resources registered yet"
          }
          body={
            hasFilters
              ? "Try another search or clear your filters."
              : "New resources will appear after they are created."
          }
          action={
            hasFilters ? (
              <button
                type="button"
                className="uc-action uc-action-primary"
                onClick={resetFilters}
              >
                Clear filters
              </button>
            ) : null
          }
        />
      ) : view === "table" ? (
        <div className="uc-table-viewport">
          <table className="uc-resource-table">
            <thead>
              <tr>
                <th>Resource</th>
                <th>Category</th>
                <th>Location</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((a) => (
                <tr key={a.id}>
                  <td>
                    <span className="uc-table-resource">
                      <AssetArtwork asset={a} />
                      <span>
                        <Link to={"/assets/" + encodeURIComponent(a.id)}>
                          {a.name}
                        </Link>
                        <small>{a.assetCode}</small>
                      </span>
                    </span>
                  </td>
                  <td>{titleCase(a.category)}</td>
                  <td>{a.location}</td>
                  <td>
                    <StatusBadge status={a.operationalStatus} />
                  </td>
                  <td>
                    <Link
                      to={"/assets/" + encodeURIComponent(a.id)}
                      className="uc-text-action"
                    >
                      View →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          className={
            view === "stack" ? "uc-resource-stack" : "uc-resource-grid"
          }
        >
          {visible.map((a, i) => (
            <AssetCard
              key={a.id}
              asset={a}
              index={i}
              stack={view === "stack"}
            />
          ))}
        </div>
      )}
      <footer className="uc-directory-footer">
        <span>
          {total
            ? [(safePage - 1) * limit + 1, "–", Math.min(safePage * limit, total), " of ", total].join("")
            : "0"}{" "}
          resources · {isDemo ? "Demo data" : "Live PostgreSQL data"}
        </span>
        <div className="uc-pager">
          <label>
            <span className="uc-visually-hidden">Results per page</span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
            >
              {[6, 12, 24].map((n) => (
                <option key={n} value={n}>
                  {n} per page
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            aria-label="Previous page"
            disabled={safePage === 1}
            onClick={() => setPage((v) => Math.max(1, v - 1))}
          >
            ←
          </button>
          <span>
            {safePage} / {pages}
          </span>
          <button
            type="button"
            aria-label="Next page"
            disabled={safePage === pages}
            onClick={() => setPage((v) => Math.min(pages, v + 1))}
          >
            →
          </button>
        </div>
      </footer>
    </main>
  );
}
