import { Link } from "react-router";
import { useWorkspace } from "../demo/WorkspaceState.js";
import UiIcon from "../components/UiIcon.jsx";
import {
  PageHeader,
  PreviewNotice,
  StatusBadge,
} from "../components/PremiumUI.jsx";

function HealthRing({ percentage }) {
  return (
    <svg
      className="uc-health-ring"
      viewBox="0 0 140 140"
      role="img"
      aria-label={`${percentage}% of sample assets operational`}
    >
      <circle
        cx="70"
        cy="70"
        r="53"
        fill="none"
        stroke="var(--line)"
        strokeWidth="13"
      />
      <circle
        cx="70"
        cy="70"
        r="53"
        fill="none"
        stroke="var(--sky)"
        strokeWidth="13"
        strokeLinecap="round"
        strokeDasharray={`${percentage * 3.33} 333`}
        transform="rotate(-90 70 70)"
      />
      <text
        x="70"
        y="76"
        textAnchor="middle"
        fill="var(--ink)"
        fontFamily="Instrument Sans"
        fontSize="25"
        fontWeight="800"
      >
        {percentage}%
      </text>
    </svg>
  );
}
export default function Dashboard() {
  const {
    assets: demoAssets,
    tickets: demoTickets,
    bookings: demoBookings,
  } = useWorkspace();
  const ready = demoAssets.filter(
    (a) => a.operationalStatus === "OPERATIONAL",
  ).length;
  const pending = demoBookings.filter((b) => b.status === "PENDING").length;
  const ongoing = demoTickets.filter((t) => t.status !== "VERIFIED").length;
  const metrics = [
    {
      label: "Total resources",
      value: demoAssets.length,
      note: "Across the organization",
      icon: "box",
    },
    {
      label: "Operational",
      value: ready,
      note: "Eligible for booking",
      icon: "bolt",
    },
    {
      label: "Pending bookings",
      value: pending,
      note: "Awaiting supervisor review",
      icon: "cal",
    },
    {
      label: "Open issues",
      value: ongoing,
      note: "Being cared for",
      icon: "wrench",
    },
  ];
  return (
    <main className="uc-main-page">
      <PageHeader
        title="Your workspace, at a glance."
        subtitle="Welcome back. Here’s what’s happening across your workspace."
        action={
          <span className="uc-date-pill">
            {new Intl.DateTimeFormat("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            }).format(new Date())}
          </span>
        }
      />
      <PreviewNotice />
      <section className="uc-dashboard-hero">
        <div className="uc-dashboard-hero-copy">
          <span className="uc-eyebrow">
            CONNECTED RESOURCES. LESS FRICTION.
          </span>
          <h2>Make room for great work.</h2>
          <p>
            Your resources, requests and repairs. Connected in one clear view.
          </p>
          <div className="uc-flex-actions">
            <Link className="uc-action uc-action-primary" to="/assets">
              Explore resources <UiIcon name="arrow" size={16} />
            </Link>
            <Link className="uc-action" to="/maintenance/report">
              Report an issue
            </Link>
          </div>
        </div>
        <div className="uc-hero-orbit" aria-hidden="true">
          <span />
          <UiIcon name="box" size={72} />
        </div>
      </section>
      <section className="uc-metric-grid" aria-label="Sample resource metrics">
        {metrics.map((m) => (
          <article className="uc-metric" key={m.label}>
            <div className="uc-metric-icon">
              <UiIcon name={m.icon} size={21} />
            </div>
            <span>{m.label}</span>
            <strong>{m.value}</strong>
            <small>{m.note}</small>
          </article>
        ))}
      </section>
      <div className="uc-two-panels">
        <section className="uc-panel">
          <div className="uc-panel-title">
            <div>
              <span className="uc-eyebrow">KEEP THINGS MOVING</span>
              <h3>Needs your attention</h3>
            </div>
            <Link className="uc-text-action" to="/maintenance">
              View all ↗
            </Link>
          </div>
          {demoTickets.map((t) => (
            <div className="uc-list-row" key={t.id}>
              <span className="uc-list-icon">
                <UiIcon name="wrench" size={21} />
              </span>
              <div>
                <strong>{t.title}</strong>
                <small>
                  {demoAssets.find((a) => a.id === t.assetId)?.name}
                </small>
              </div>
              <StatusBadge status={t.status} />
            </div>
          ))}
        </section>
        <section className="uc-panel">
          <div className="uc-panel-title">
            <div>
              <span className="uc-eyebrow">RESOURCE HEALTH</span>
              <h3>Ready for what’s next</h3>
            </div>
          </div>
          <div className="uc-health-comparison">
            <HealthRing
              percentage={
                demoAssets.length
                  ? Math.round((ready / demoAssets.length) * 100)
                  : 0
              }
            />
            <div>
              <div className="uc-health-value">
                {ready}
                <span>/{demoAssets.length}</span>
              </div>
              <p>
                Resources operational
                <br />
                Time-slot availability is separate
              </p>
            </div>
          </div>
          <p className="uc-muted uc-health-caption">
            {
              demoAssets.filter(
                (a) => a.operationalStatus === "UNDER_MAINTENANCE",
              ).length
            }{" "}
            in maintenance ·{" "}
            {
              demoAssets.filter((a) => a.operationalStatus === "UNAVAILABLE")
                .length
            }{" "}
            unavailable ·{" "}
            {demoAssets.filter((a) => a.operationalStatus === "RETIRED").length}{" "}
            retired
          </p>
        </section>
      </div>
      <section className="uc-panel uc-activity-panel">
        <div className="uc-panel-title">
          <div>
            <span className="uc-eyebrow">YOUR RECENT ACTIVITY</span>
            <h3>Small steps. Everything connected.</h3>
          </div>
          <span className="uc-demo-tag">Browser-local demo</span>
        </div>
        <div className="uc-list-row">
          <span className="uc-list-icon">
            <UiIcon name="check" />
          </span>
          <div>
            <strong>Workspace ready to explore</strong>
            <small>Sample activity · Not a live backend event</small>
          </div>
        </div>
      </section>
    </main>
  );
}
