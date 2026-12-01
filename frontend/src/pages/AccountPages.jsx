import QRCode from "../components/QRCode.jsx";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { useAuth } from "../contexts/AuthContext.js";
import { useWorkspace } from "../demo/WorkspaceState.js";
import { isDemo } from "../app/config.js";
import {
  PageHeader,
  PreviewNotice,
  AssetArtwork,
  StatusBadge,
  EmptyState,
} from "../components/PremiumUI.jsx";
import {
  ErrorNotice,
  Loading,
  StatusPage,
  Unavailable,
  Dialog,
} from "../components/States.jsx";
export function Profile() {
  const { user } = useAuth();
  const { role, organization } = useWorkspace();
  return (
    <main className="uc-main-page">
      <PageHeader
        title="Your place in the workspace."
        subtitle="Account and appearance"
      />
      <PreviewNotice />
      <div className="uc-two-panels">
        <section className="uc-panel">
          <h3>{user.name}</h3>
          <dl className="uc-detail-list">
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Organization</dt>
              <dd>{organization.name}</dd>
            </div>
            <div>
              <dt>{isDemo ? "Preview role" : "Verified role"}</dt>
              <dd>{role}</dd>
            </div>
          </dl>
          <p className="uc-muted">
            Profile updates and password changes await backend endpoints. No
            changes are simulated in live mode.
          </p>
        </section>
        <section className="uc-panel">
          <h3>Make it feel like you.</h3>
          <p className="uc-muted">
            Use the appearance controls below to choose light, dark or automatic
            (day/night) themes. Calm mode pauses ambient motion; system
            reduced-motion settings are also respected.
          </p>
          <p className="uc-muted">
            Preferences stay on this browser and are separate from
            authentication.
          </p>
        </section>
      </div>
    </main>
  );
}
export function PublicAsset() {
  const { id } = useParams();
  const w = useWorkspace();
  if (!isDemo) return <Unavailable feature="Public resource lookup" />;
  const asset = w.assets.find((a) => a.id === id);
  if (!asset) return <StatusPage />;
  return (
    <main className="uc-main-page uc-public-page">
      <PageHeader
        eyebrow="UNICORE · PUBLIC RESOURCE PREVIEW"
        title={asset.name}
        subtitle={asset.assetCode}
      />
      <PreviewNotice />
      <section className="uc-panel">
        <AssetArtwork asset={asset} />
        <StatusBadge status={asset.operationalStatus} />
        <p>{asset.description}</p>
        <p className="uc-muted">
          {asset.location} · {asset.category}
        </p>
        <p className="uc-muted">
          This public preview intentionally excludes people, booking purposes
          and repair notes.
        </p>
        <div className="uc-flex-actions">
          <Link className="uc-action uc-action-primary" to="/login">
            Sign in to request access
          </Link>
          <button className="uc-action" onClick={() => window.print()}>
            Print asset label
          </button>
        </div>
        <p className="uc-muted">Scan to open this public lookup:</p>
        <QRCode value={`${window.location.origin}/public/assets/${asset.id}`} />
        <code className="uc-url">
          {window.location.origin}/public/assets/{asset.id}
        </code>
      </section>
    </main>
  );
}
const states = [
  "Empty",
  "Loading",
  "Error",
  "Offline",
  "Slow network",
  "No search results",
  "Permission denied",
  "Session expired",
  "Validation",
  "Success",
];
export function StateShowcase() {
  const [state, setState] = useState("Empty");
  const [dialog, setDialog] = useState(false);
  return (
    <main className="uc-main-page">
      <PageHeader
        title="Every state deserves care."
        subtitle="Development showcase · These states are deliberately simulated"
      />
      <div className="uc-wf-tabs">
        {states.map((s) => (
          <button
            className={state === s ? "active" : ""}
            key={s}
            onClick={() => setState(s)}
          >
            {s}
          </button>
        ))}
      </div>
      <section className="uc-panel">
        {state === "Empty" && <EmptyState />}
        {state === "No search results" && (
          <EmptyState
            title="No results found"
            body="Try a broader search or clear filters."
          />
        )}
        {["Loading", "Slow network"].includes(state) && (
          <Loading slow={state === "Slow network"} />
        )}{" "}
        {state === "Error" && (
          <ErrorNotice
            error={
              new Error("The simulated server could not complete this request.")
            }
            retry={() => setState("Success")}
          />
        )}{" "}
        {state === "Offline" && (
          <p role="status">
            You are offline. Check your connection before retrying.
          </p>
        )}
        {state === "Permission denied" && <StatusPage type="403" />}
        {state === "Session expired" && <StatusPage type="session" />}
        {state === "Validation" && (
          <ErrorNotice
            error={
              new Error("Choose a future booking time and provide a purpose.")
            }
          />
        )}{" "}
        {state === "Success" && (
          <p role="status">✓ Simulated operation completed.</p>
        )}
      </section>
      <button className="uc-action" onClick={() => setDialog(true)}>
        Preview confirmation dialog
      </button>
      {dialog && (
        <Dialog title="A considered decision" onClose={() => setDialog(false)}>
          <p>
            Keyboard focus stays inside this dialog. Escape returns you to the
            page.
          </p>
          <button
            className="uc-action uc-action-primary"
            onClick={() => {
              setDialog(false);
              setState("Success");
            }}
          >
            Confirm preview
          </button>
        </Dialog>
      )}
    </main>
  );
}
