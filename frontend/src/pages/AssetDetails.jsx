import { useWorkspace, canManage } from "../demo/WorkspaceState.js";
import { Link, useParams } from "react-router";
import { titleCase } from "../utils/format.js";
import {
  PageHeader,
  PreviewNotice,
  StatusBadge,
  AssetArtwork,
} from "../components/PremiumUI.jsx";
export default function AssetDetails() {
  const { assets: demoAssets, role } = useWorkspace();
  const { id } = useParams();
  const a = demoAssets.find((item) => item.id === id);
  if (!a)
    return (
      <main className="uc-main-page">
        <PageHeader
          title="Resource not found"
          subtitle="This sample asset does not exist."
        />
        <Link className="uc-action uc-action-primary" to="/assets">
          Back to directory
        </Link>
      </main>
    );
  return (
    <main className="uc-main-page">
      <PageHeader
        title={a.name}
        subtitle={`${a.assetCode} · ${a.location}`}
        action={
          <Link className="uc-action" to="/assets">
            ← Directory
          </Link>
        }
      />
      <PreviewNotice />
      <div className="uc-two-panels uc-detail-panels">
        <section className="uc-panel">
          <AssetArtwork asset={a} />
          <div className="uc-panel-title">
            <h3>Resource overview</h3>
            <StatusBadge status={a.operationalStatus} />
          </div>
          <p className="uc-muted">{a.description}</p>
          <div className="uc-flex-actions">
            <Link
              className="uc-action uc-action-primary"
              to={`/availability?asset=${encodeURIComponent(a.id)}`}
            >
              Book a time
            </Link>
            <Link
              className="uc-action"
              to={`/maintenance/report?asset=${encodeURIComponent(a.id)}`}
            >
              Report issue
            </Link>
          </div>
        </section>
        <section className="uc-panel">
          <span className="uc-eyebrow">INVENTORY DETAILS</span>
          <h3>Everything in one place</h3>
          <dl className="uc-detail-list">
            <div>
              <dt>Asset code</dt>
              <dd>{a.assetCode}</dd>
            </div>
            <div>
              <dt>Category</dt>
              <dd>{titleCase(a.category)}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{a.location}</dd>
            </div>
            <div>
              <dt>Operational status</dt>
              <dd>
                <StatusBadge status={a.operationalStatus} />
              </dd>
            </div>
          </dl>
          <div className="uc-flex-actions">
            {canManage(role) && (
              <Link className="uc-action" to={`/assets/${a.id}/edit`}>
                Edit asset
              </Link>
            )}
            <Link className="uc-action" to={`/public/assets/${a.id}`}>
              Public QR view
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
