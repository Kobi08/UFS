import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import {
  useWorkspace,
  resourceFor,
  userName,
  technicianId,
  canManage,
  canApprove,
  canRepair,
} from "../demo/WorkspaceState.js";
import {
  PageHeader,
  PreviewNotice,
  StatusBadge,
  EmptyState,
} from "../components/PremiumUI.jsx";
import UiIcon from "../components/UiIcon.jsx";
import "./Workflows.css";

const states = [
  "REPORTED",
  "ASSIGNED",
  "IN_PROGRESS",
  "AWAITING_VERIFICATION",
  "VERIFIED",
];
const stateNames = {
  REPORTED: "Reported",
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In progress",
  AWAITING_VERIFICATION: "To verify",
  VERIFIED: "Verified",
};
function AlertText({ children }) {
  return children ? (
    <div className="uc-wf-error" role="alert">
      <UiIcon name="alert" size={17} />
      {children}
    </div>
  ) : null;
}
function TicketTable({ tickets, empty = "No issues found" }) {
  const { assets: demoAssets } = useWorkspace();
  return tickets.length === 0 ? (
    <div className="uc-panel">
      <EmptyState
        title={empty}
        body="Try another filter or report a new issue."
        action={
          <Link to="/maintenance/report" className="uc-action">
            Report an issue
          </Link>
        }
      />
    </div>
  ) : (
    <div className="uc-table-viewport">
      <table className="uc-resource-table uc-wf-table">
        <thead>
          <tr>
            <th>Issue / resource</th>
            <th>Severity</th>
            <th>Assigned to</th>
            <th>Stage</th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((t) => (
            <tr key={t.id}>
              <td>
                <strong>{t.title}</strong>
                <small>{resourceFor(demoAssets, t.assetId)?.name}</small>
              </td>
              <td>
                <span
                  className={"uc-wf-severity uc-wf-" + t.severity.toLowerCase()}
                >
                  {t.severity.toLowerCase()}
                </span>
              </td>
              <td>{t.assignedTo ? userName(t.assignedTo) : "Unassigned"}</td>
              <td>
                <StatusBadge status={t.status} />
              </td>
              <td>
                <Link
                  className="uc-action"
                  to={`/maintenance/${encodeURIComponent(t.id)}`}
                >
                  Details <UiIcon name="arrow" size={15} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function MaintenanceTickets() {
  const { assets: demoAssets, tickets } = useWorkspace();
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const filtered = tickets.filter(
    (t) =>
      (filter === "ALL" || t.status === filter) &&
      (t.title + " " + resourceFor(demoAssets, t.assetId)?.name)
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  return (
    <main className="uc-main-page">
      <PageHeader
        title="Keep good work moving."
        subtitle="Report, assign, repair and verify. Every step has an owner."
        action={
          <Link
            className="uc-action uc-action-primary"
            to="/maintenance/report"
          >
            <UiIcon name="plus" size={17} /> Report an issue
          </Link>
        }
      />
      <PreviewNotice />
      <div className="uc-wf-toolbar">
        <div
          className="uc-wf-tabs"
          role="group"
          aria-label="Repair status filter"
        >
          {["ALL", ...states].map((s) => (
            <button
              type="button"
              className={filter === s ? "active" : ""}
              aria-pressed={filter === s}
              key={s}
              onClick={() => setFilter(s)}
            >
              {s === "ALL" ? "All issues" : stateNames[s]}
            </button>
          ))}
        </div>
        <label className="uc-wf-search">
          Search issues
          <input
            type="search"
            placeholder="Issue or resource"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      <TicketTable tickets={filtered} />
      <p className="uc-wf-footnote">
        {filtered.length} visible sample issue{filtered.length !== 1 ? "s" : ""}{" "}
        · No backend connection
      </p>
    </main>
  );
}
export function ReportIssue() {
  const { assets: demoAssets, createTicket } = useWorkspace();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [assetId, setAssetId] = useState(() =>
    demoAssets.some((a) => a.id === params.get("asset"))
      ? params.get("asset")
      : "demo-prn-002",
  );
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState("MEDIUM");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const id = createTicket({ assetId, title, severity, description });
      navigate(`/maintenance/${encodeURIComponent(id)}`);
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <main className="uc-main-page">
      <PageHeader
        title="Better equipment starts with a report."
        subtitle="Tell your team what needs attention and help keep resources reliable."
        action={
          <Link className="uc-action" to="/maintenance">
            ← Maintenance
          </Link>
        }
      />
      <PreviewNotice />
      <div className="uc-two-panels">
        <section className="uc-panel">
          <span className="uc-eyebrow">REPORT A MAINTENANCE ISSUE</span>
          <h3>What's happening?</h3>
          <form className="uc-wf-form" onSubmit={submit}>
            <label>
              Resource
              <select
                value={assetId}
                onChange={(e) => setAssetId(e.target.value)}
                required
              >
                {demoAssets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {a.assetCode}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Issue title
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                minLength={5}
                maxLength={80}
                placeholder="e.g. Equipment display flickers"
              />
            </label>
            <label>
              Severity
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </label>
            <label>
              Description
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                required
                minLength={10}
                maxLength={1000}
                placeholder="Describe what happened and what you have already checked"
              />
            </label>
            <AlertText>{error}</AlertText>
            <button className="uc-action uc-action-primary" type="submit">
              Submit demo report <UiIcon name="arrow" size={17} />
            </button>
          </form>
        </section>
        <aside className="uc-panel">
          <span className="uc-eyebrow">GOOD TO KNOW</span>
          <h3>Clear reports help everyone.</h3>
          <p className="uc-muted">
            Describe the symptoms you observed, when they started and whether
            others can safely use the equipment.
          </p>
          <div className="uc-wf-hint">
            Newly reported issues enter the <strong>Reported</strong> queue. A
            manager can assign them to a technician, who can complete the repair
            before supervisor verification.
          </div>
          <p className="uc-muted">
            This form writes only to browser-local preview data; it does not
            notify anyone. Active issues block the simulated asset from booking.
          </p>
        </aside>
      </div>
    </main>
  );
}
function StageRail({ state }) {
  const current = states.indexOf(state);
  return (
    <ol className="uc-wf-rail">
      {states.map((s, i) => (
        <li key={s} className={i <= current ? "done" : ""}>
          <span>{i + 1}</span>
          <small>{stateNames[s]}</small>
        </li>
      ))}
    </ol>
  );
}
export function MaintenanceDetails() {
  const { id } = useParams();
  const { assets: demoAssets, tickets, role, changeTicket } = useWorkspace();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const t = tickets.find((x) => x.id === id);
  if (!t)
    return (
      <main className="uc-main-page">
        <PageHeader
          title="Issue not found"
          subtitle="This preview issue could not be found."
        />
        <Link to="/maintenance" className="uc-action">
          Back to Maintenance
        </Link>
      </main>
    );
  const asset = resourceFor(demoAssets, t.assetId);
  const actions = [];
  if (t.status === "REPORTED" && canManage(role))
    actions.push({
      code: "assign",
      label: "Assign to technician",
      primary: true,
    });
  if (
    t.status === "ASSIGNED" &&
    canRepair(role) &&
    t.assignedTo === technicianId
  )
    actions.push({ code: "start", label: "Start repair", primary: true });
  if (
    t.status === "IN_PROGRESS" &&
    canRepair(role) &&
    t.assignedTo === technicianId
  )
    actions.push({
      code: "submit",
      label: "Submit for verification",
      primary: true,
    });
  if (t.status === "AWAITING_VERIFICATION" && canApprove(role)) {
    actions.push(
      { code: "verify", label: "Verify repair", primary: true },
      { code: "return", label: "Return for more work", primary: false },
    );
  }
  function act(code) {
    setError("");
    try {
      changeTicket(id, code, note);
      setNote("");
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <main className="uc-main-page">
      <PageHeader
        title={t.title}
        subtitle={`${t.id} · ${asset?.name || "Unknown resource"}`}
        action={
          <Link className="uc-action" to="/maintenance">
            ← Issue queue
          </Link>
        }
      />
      <PreviewNotice />
      <section className="uc-panel uc-wf-progress">
        <div className="uc-panel-title">
          <div>
            <span className="uc-eyebrow">WORKFLOW STATUS</span>
            <h3>Every step is visible.</h3>
          </div>
          <StatusBadge status={t.status} />
        </div>
        <StageRail state={t.status} />
      </section>
      <div className="uc-two-panels">
        <section className="uc-panel">
          <span className="uc-eyebrow">ISSUE DETAILS</span>
          <h3>Know what needs care.</h3>
          <p className="uc-muted">{t.description}</p>
          <dl className="uc-detail-list">
            <div>
              <dt>Resource</dt>
              <dd>{asset?.name || "Unknown"}</dd>
            </div>
            <div>
              <dt>Severity</dt>
              <dd>
                <span
                  className={"uc-wf-severity uc-wf-" + t.severity.toLowerCase()}
                >
                  {t.severity.toLowerCase()}
                </span>
              </dd>
            </div>
            <div>
              <dt>Reported by</dt>
              <dd>{userName(t.reporterId)}</dd>
            </div>
            <div>
              <dt>Assigned to</dt>
              <dd>
                {t.assignedTo ? userName(t.assignedTo) : "Not yet assigned"}
              </dd>
            </div>
          </dl>
          <h3 className="uc-wf-subheading">Repair history</h3>
          <ol className="uc-wf-history">
            {t.history.map((h, i) => (
              <li key={`${i}-${h.state}`}>
                <strong>{stateNames[h.state]}</strong>
                <small>{h.note}</small>
              </li>
            ))}
          </ol>
        </section>
        <aside className="uc-panel">
          <span className="uc-eyebrow">WORKSPACE ACTIONS</span>
          <h3>Next responsible step.</h3>
          <p className="uc-muted">
            The available controls reflect your chosen{" "}
            <strong>demo perspective</strong>. They do not grant server
            permissions.
          </p>
          <AlertText>{error}</AlertText>
          {actions.length > 0 ? (
            <>
              <label className="uc-wf-form uc-wf-review-note">
                Repair / review note
                <textarea
                  rows="4"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={
                    actions.some((a) => a.code === "submit")
                      ? "Describe completed work (required to submit)"
                      : "Add a note about the action"
                  }
                />
              </label>
              <div className="uc-flex-actions">
                {actions.map((a) => (
                  <button
                    key={a.code}
                    type="button"
                    className={
                      "uc-action" + (a.primary ? " uc-action-primary" : "")
                    }
                    onClick={() => act(a.code)}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className="uc-wf-hint">
              No actions available for this issue at its current stage and
              preview role.
            </p>
          )}
          <p className="uc-muted">
            Verification restores demo availability only after all issues on
            this resource are verified. Retired assets stay retired.
          </p>
        </aside>
      </div>
    </main>
  );
}
export function TechnicianWorkspace() {
  const { assets: demoAssets, tickets, role } = useWorkspace();
  if (!canRepair(role))
    return (
      <main className="uc-main-page">
        <PageHeader
          title="Technician workspace"
          subtitle="Repair tasks assigned to the current technician"
        />
        <PreviewNotice />
        <div className="uc-panel">
          <EmptyState
            title="Technician perspective required"
            body="Choose Technician in the demo role selector to see assigned maintenance jobs."
          />
        </div>
      </main>
    );
  const own = tickets.filter(
    (t) => t.assignedTo === technicianId && t.status !== "VERIFIED",
  );
  return (
    <main className="uc-main-page">
      <PageHeader
        title="The work that keeps work moving."
        subtitle="Your assigned repairs, next actions and verification queue."
      />
      <PreviewNotice />
      {own.length === 0 ? (
        <div className="uc-panel">
          <EmptyState
            title="Nothing assigned right now"
            body="Any new repair assignments will appear in your workspace."
          />
        </div>
      ) : (
        <div className="uc-wf-card-stack">
          {own.map((t) => (
            <article className="uc-panel uc-wf-review" key={t.id}>
              <div className="uc-panel-title">
                <div>
                  <span className="uc-eyebrow">ASSIGNED MAINTENANCE</span>
                  <h3>{t.title}</h3>
                </div>
                <StatusBadge status={t.status} />
              </div>
              <p className="uc-muted">
                {resourceFor(demoAssets, t.assetId)?.name} ·{" "}
                {t.severity.toLowerCase()} severity
              </p>
              <Link
                to={`/maintenance/${encodeURIComponent(t.id)}`}
                className="uc-action uc-action-primary"
              >
                Open repair <UiIcon name="arrow" size={17} />
              </Link>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
