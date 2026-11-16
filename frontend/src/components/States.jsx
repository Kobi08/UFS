import { Component, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { EmptyState, PageHeader } from "./PremiumUI.jsx";
export function ErrorNotice({ error, retry }) {
  return (
    <div className="uc-wf-error" role="alert">
      <div>
        <strong>
          {error?.status === 403
            ? "Permission denied"
            : error?.status === 409
              ? "Update conflict"
              : "Unable to complete request"}
        </strong>
        <p>{error?.message || String(error)}</p>
        {retry && (
          <button className="uc-action" onClick={retry}>
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
export function Loading({ slow = false }) {
  return (
    <div role="status" aria-busy="true">
      <p>
        {slow
          ? "This is taking longer than expected…"
          : "Loading your workspace…"}
      </p>
      {[1, 2, 3].map((n) => (
        <div className="uc-skeleton" key={n} />
      ))}
    </div>
  );
}
export function Unavailable({ feature = "This feature" }) {
  return (
    <main className="uc-main-page">
      <PageHeader
        title={`${feature} is awaiting its API.`}
        subtitle="Live mode · No sample records or simulated saves"
      />
      <section className="uc-panel">
        <EmptyState
          title="Backend capability unavailable"
          body="The verified main branch does not implement this workflow. Your team needs to provide the endpoint, authorization and data contract before live use."
          action={
            <Link to="/dashboard" className="uc-action">
              Back to workspace
            </Link>
          }
        />
      </section>
    </main>
  );
}
export function StatusPage({ type = "404" }) {
  const copy = {
    403: ["Permission denied", "Your current role cannot open this page."],
    404: ["Page not found", "Check the address or return to your workspace."],
    session: [
      "Your session has expired",
      "Sign in again to continue. Unsaved changes may need to be entered again.",
    ],
  }[type];
  return (
    <main className="uc-main-page">
      <PageHeader
        eyebrow={type === "session" ? "SESSION" : type}
        title={copy[0]}
        subtitle={copy[1]}
      />
      <Link
        className="uc-action uc-action-primary"
        to={type === "session" ? "/login" : "/dashboard"}
      >
        {type === "session" ? "Sign in again" : "Return to dashboard"}
      </Link>
    </main>
  );
}
export function Connectivity() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  return online ? null : (
    <div className="uc-offline" role="status">
      You are offline. Live requests need a connection. Demo changes remain on
      this device.
    </div>
  );
}
export function Dialog({ title, children, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    ref.current.showModal();
    return () => previous?.focus();
  }, []);
  return (
    <dialog
      className="uc-dialog uc-panel"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="uc-panel-title">
        <h3>{title}</h3>
        <button
          className="uc-action"
          aria-label="Close dialog"
          onClick={onClose}
        >
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
export class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    return this.state.error ? (
      <main className="uc-main-page">
        <ErrorNotice
          error={
            new Error(
              "This screen could not render. Reload to recover; persisted demo records are kept.",
            )
          }
          retry={() => window.location.reload()}
        />
      </main>
    ) : (
      this.props.children
    );
  }
}
