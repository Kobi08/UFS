import { useCallback, useMemo } from "react";
import { Link, useParams } from "react-router";
import { createApiClient } from "../services/apiClient.js";
// QR scans use the frontend's same-origin /api proxy on phone and desktop.
import { fetchPublicAsset } from "../services/publicAssetsApi.js";
import { useRequest } from "../hooks/useRequest.js";
import { PageHeader, StatusBadge } from "../components/PremiumUI.jsx";
import { ErrorNotice, Loading } from "../components/States.jsx";
import "./QrAsset.css";

export function LivePublicAsset() {
  // Public route is outside Protected: no sign-in and no bearer token.
  const { id: qrToken } = useParams();
  const request = useMemo(
    () => createApiClient({ baseUrl: "", token: "" }), []
  );
  const load = useCallback(
    signal => fetchPublicAsset(request, qrToken, signal),
    [request, qrToken]
  );
  const { data: asset, loading, slow, error, retry } = useRequest(load);
  return (
    <main className="uc-main-page uc-public-page uc-qr-public-page">
      <PageHeader
        eyebrow="UNICORE / PUBLIC RESOURCE IDENTIFICATION"
        title="Identify a resource."
        subtitle="Current basic information from the UniCore inventory."
      />
      {loading ? <Loading slow={slow} /> : error ? (
        <section className="uc-panel">
          {error.status === 404 ? (
            <p role="alert">This QR label does not match an available asset.</p>
          ) : <ErrorNotice error={error} retry={retry} />}
        </section>
      ) : asset ? (
        <section className="uc-panel uc-qr-public-info">
          <span className="uc-eyebrow">ASSET IDENTIFICATION</span>
          <h2>{asset.name}</h2>
          <p className="uc-muted">Asset code: <strong>{asset.assetCode}</strong></p>
          <StatusBadge status={asset.operationalStatus} />
          <p className="uc-muted">
            This public page contains identification only. Sign in to view
            authorized details or perform protected actions.
          </p>
          <div className="uc-flex-actions">
            <Link className="uc-action uc-action-primary" to="/login">
              Sign in to UniCore
            </Link>
          </div>
        </section>
      ) : null}
    </main>
  );
}
