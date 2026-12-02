import { StatusPage } from "../components/States.jsx";
import { useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import {
  useWorkspace,
  humanDate,
  todayISO,
  endTime,
  intervalsOverlap,
  resourceFor,
  currentUserId,
  userName,
  canApprove,
  START_HOUR,
  END_HOUR,
} from "../demo/WorkspaceState.js";
import {
  PageHeader,
  PreviewNotice,
  StatusBadge,
  EmptyState,
} from "../components/PremiumUI.jsx";
import UiIcon from "../components/UiIcon.jsx";
import "./Workflows.css";

function RelatedAsset({ assetId }) {
  const { assets: demoAssets } = useWorkspace();
  const asset = resourceFor(demoAssets, assetId);
  return (
    <span className="uc-wf-resource">
      <strong>{asset?.name || "Unknown resource"}</strong>
      <small>{asset?.assetCode || assetId}</small>
    </span>
  );
}
function AlertText({ children }) {
  return children ? (
    <div className="uc-wf-error" role="alert">
      <UiIcon name="alert" size={17} />
      {children}
    </div>
  ) : null;
}
function DemoPill() {
  return <span className="uc-wf-demo-pill">PREVIEW · NO LIVE API</span>;
}
function EmptyTable({ title, body, action }) {
  return (
    <div className="uc-panel">
      <EmptyState title={title} body={body} action={action} />
    </div>
  );
}
function bookingCell(b) {
  return `${humanDate(b.date)} · ${b.startTime}–${b.endTime}`;
}
function isUpcoming(b) {
  return new Date(`${b.date}T${b.startTime}:00`).getTime() > Date.now();
}
function ClockPicker({ value, onChange }) {
  const ref = useRef(null);
  const dragging = useRef(false);
  const hour = Number(value.split(":")[0]);
  function fromEvent(e) {
    if (!ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    const theta = (Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2);
    const h = Math.max(
      START_HOUR,
      Math.min(
        END_HOUR - 1,
        (Math.round((theta / (Math.PI * 2)) * 12) % 12) + 8,
      ),
    );
    onChange(`${String(h).padStart(2, "0")}:00`);
  }
  function move(e) {
    if (dragging.current) fromEvent(e);
  }
  const angle = ((hour - 8 + Number(value.split(":")[1] || 0) / 60) / 12) * 360;
  return (
    <div className="uc-clock-box">
      <div className="uc-clock-top">
        <span className="uc-eyebrow">ROTARY TIME SELECTOR</span>
        <strong>{value}</strong>
      </div>
      <svg
        ref={ref}
        className="uc-booking-clock"
        viewBox="0 0 260 260"
        role="slider"
        tabIndex={0}
        aria-label="Booking start time"
        aria-valuemin={START_HOUR}
        aria-valuemax={END_HOUR - 1}
        aria-valuenow={hour}
        aria-valuetext={value}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            onChange(
              `${String(Math.min(END_HOUR - 1, hour + 1)).padStart(2, "0")}:00`,
            );
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            onChange(
              `${String(Math.max(START_HOUR, hour - 1)).padStart(2, "0")}:00`,
            );
          }
        }}
        onPointerDown={(e) => {
          dragging.current = true;
          ref.current?.setPointerCapture(e.pointerId);
          fromEvent(e);
        }}
        onPointerMove={move}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <defs>
          <linearGradient id="uc-clock-edge" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#16bafa" />
            <stop offset="1" stopColor="#ff2e93" />
          </linearGradient>
        </defs>
        <circle
          cx="130"
          cy="130"
          r="101"
          fill="none"
          stroke="var(--line)"
          strokeWidth="13"
        />
        <circle
          cx="130"
          cy="130"
          r="101"
          fill="none"
          stroke="url(#uc-clock-edge)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${Math.max(2, ((hour - 8) / 12) * 635)} 635`}
          transform="rotate(-90 130 130)"
        />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6 - Math.PI / 2;
          const x = 130 + 83 * Math.cos(a),
            y = 130 + 83 * Math.sin(a);
          return (
            <text
              key={i}
              x={x}
              y={y + 4}
              textAnchor="middle"
              fill="var(--mut)"
              fontSize="10"
              fontWeight="700"
            >
              {i + 8 > 19 ? i - 4 : i + 8}
            </text>
          );
        })}
        <g transform={`rotate(${angle} 130 130)`}>
          <path
            d="M130 130L130 47"
            stroke="var(--pink)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle
            cx="130"
            cy="47"
            r="11"
            fill="var(--cardS)"
            stroke="var(--pink)"
            strokeWidth="4"
          />
        </g>
        <circle cx="130" cy="130" r="9" fill="var(--sky)" />
        <text
          x="130"
          y="171"
          fontSize="13"
          fontWeight="800"
          textAnchor="middle"
          fill="var(--ink)"
        >
          {value}
        </text>
      </svg>
      <p className="uc-muted">
        Drag the hand or use arrow keys to choose an hour.
      </p>
    </div>
  );
}
export function Availability() {
  const { assets: demoAssets, bookings, createBooking } = useWorkspace();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [assetId, setAssetId] = useState(() => {
    const p = params.get("asset");
    return demoAssets.some((a) => a.id === p) ? p : "demo-osc-001";
  });
  const [date, setDate] = useState(todayISO(1));
  const [startTime, setStartTime] = useState("10:00");
  const [duration, setDuration] = useState(2);
  const [purpose, setPurpose] = useState("");
  const [error, setError] = useState("");
  const asset = resourceFor(demoAssets, assetId);
  const chosen = {
    date,
    startTime,
    endTime: endTime(startTime, Number(duration)),
  };
  const collision = bookings.find(
    (b) =>
      b.assetId === assetId &&
      b.date === date &&
      b.status === "APPROVED" &&
      intervalsOverlap(b, chosen),
  );
  function onSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const id = createBooking({ assetId, date, startTime, duration, purpose });
      navigate(`/bookings/${encodeURIComponent(id)}`);
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <main className="uc-main-page">
      <PageHeader
        title="Make time for great work."
        subtitle="Find a resource, choose your hours and submit a booking request."
        action={
          <Link className="uc-action" to="/bookings">
            My bookings <UiIcon name="arrow" size={16} />
          </Link>
        }
      />
      <PreviewNotice />
      <div className="uc-two-panels uc-wf-booking-panels">
        <section className="uc-panel">
          <div className="uc-panel-title">
            <div>
              <span className="uc-eyebrow">YOUR RESOURCE & TIME</span>
              <h3>Reserve your moment.</h3>
            </div>
            <DemoPill />
          </div>
          <form onSubmit={onSubmit} className="uc-wf-form">
            <label>
              Resource
              <select
                required
                value={assetId}
                onChange={(e) => setAssetId(e.target.value)}
              >
                {demoAssets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {a.assetCode}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Booking date
              <input
                type="date"
                required
                value={date}
                min={todayISO()}
                onInput={(e) => setDate(e.currentTarget.value)}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <div className="uc-wf-form-grid">
              <label>
                Start time
                <input
                  type="time"
                  min="08:00"
                  max="17:00"
                  step="900"
                  required
                  value={startTime}
                  onInput={(e) => setStartTime(e.currentTarget.value)}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </label>
              <label>
                Duration
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n} hour{n !== 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Purpose
              <textarea
                required
                minLength={5}
                maxLength={250}
                rows={3}
                placeholder="What will you use the resource for?"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              />
            </label>
            <AlertText>{error}</AlertText>
            <div className="uc-wf-summary">
              <strong>{humanDate(date)}</strong>
              <span>
                {startTime} – {chosen.endTime}
              </span>
              {asset?.operationalStatus === "OPERATIONAL" ? (
                collision ? (
                  <span className="uc-wf-unavailable">
                    Overlaps an approved booking
                  </span>
                ) : (
                  <span className="uc-wf-available">
                    No approved conflict for this time
                  </span>
                )
              ) : (
                <span className="uc-wf-unavailable">
                  Resource is not currently operational
                </span>
              )}
            </div>
            <button className="uc-action uc-action-primary" type="submit">
              Request booking <UiIcon name="arrow" size={17} />
            </button>
          </form>
        </section>
        <section className="uc-panel">
          <ClockPicker value={startTime} onChange={setStartTime} />
          <div className="uc-panel-title uc-wf-slots-title">
            <h3>Daily availability</h3>
            <span className="uc-muted">{humanDate(date)}</span>
          </div>
          <div className="uc-wf-slot-grid">
            {Array.from({ length: END_HOUR - START_HOUR }, (_, i) => {
              const time = `${String(i + START_HOUR).padStart(2, "0")}:00`;
              const blocked =
                asset?.operationalStatus !== "OPERATIONAL" ||
                bookings.some(
                  (b) =>
                    b.assetId === assetId &&
                    b.date === date &&
                    b.status === "APPROVED" &&
                    intervalsOverlap(b, {
                      startTime: time,
                      endTime: endTime(time, 1),
                    }),
                );
              return (
                <button
                  key={time}
                  type="button"
                  className={
                    "uc-wf-slot" +
                    (blocked ? " is-booked" : "") +
                    (startTime === time ? " is-selected" : "")
                  }
                  disabled={blocked}
                  aria-pressed={startTime === time}
                  onClick={() => setStartTime(time)}
                >
                  <strong>{time}</strong>
                  <small>{blocked ? "Booked" : "Available"}</small>
                </button>
              );
            })}
          </div>
          <p className="uc-muted">
            Preview only. Final availability and conflict checks must be
            enforced by the backend.
          </p>
        </section>
      </div>
    </main>
  );
}
export function MyBookings() {
  const { assets: demoAssets, bookings } = useWorkspace();
  const [status, setStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const own = bookings.filter((b) => b.requestedBy === currentUserId);
  const view = own.filter(
    (b) =>
      (status === "ALL" || b.status === status) &&
      `${resourceFor(demoAssets, b.assetId)?.name || ""} ${b.purpose}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <main className="uc-main-page">
      <PageHeader
        title="Make time for what matters."
        subtitle="Your requests, confirmed sessions and booking history."
        action={
          <Link className="uc-action uc-action-primary" to="/availability">
            Find a resource
          </Link>
        }
      />
      <PreviewNotice />
      <div className="uc-wf-toolbar">
        <label className="uc-wf-search">
          Search bookings
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Resource or purpose"
          />
        </label>
        <div
          className="uc-wf-tabs"
          role="group"
          aria-label="Booking status filter"
        >
          {["ALL", "PENDING", "APPROVED", "REJECTED", "CANCELLED"].map((s) => (
            <button
              key={s}
              type="button"
              className={status === s ? "active" : ""}
              aria-pressed={status === s}
              onClick={() => setStatus(s)}
            >
              {s === "ALL" ? "All requests" : s.toLowerCase()}
            </button>
          ))}
        </div>
      </div>
      {view.length === 0 ? (
        <EmptyTable
          title="No matching bookings"
          body="Try another filter or submit your first request."
          action={
            <Link className="uc-action uc-action-primary" to="/availability">
              Find a resource
            </Link>
          }
        />
      ) : (
        <div className="uc-table-viewport">
          <table className="uc-resource-table uc-wf-table">
            <thead>
              <tr>
                <th>Resource / purpose</th>
                <th>When</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {view.map((b) => (
                <tr key={b.id}>
                  <td>
                    <RelatedAsset assetId={b.assetId} />
                    <small>{b.purpose}</small>
                  </td>
                  <td>{bookingCell(b)}</td>
                  <td>
                    <StatusBadge status={b.status} />
                  </td>
                  <td>
                    <Link
                      className="uc-action"
                      to={`/bookings/${encodeURIComponent(b.id)}`}
                    >
                      Details <UiIcon name="arrow" size={15} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="uc-wf-footnote">
        {view.length} booking{view.length !== 1 ? "s" : ""} in this demo view ·
        No database records loaded
      </p>
    </main>
  );
}
export function BookingDetails() {
  const { id } = useParams();
  const { assets: demoAssets, bookings, role, changeBooking } = useWorkspace();
  const b = bookings.find((x) => x.id === id);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  if (b && b.requestedBy !== currentUserId && !canApprove(role))
    return <StatusPage type="403" />;
  if (!b)
    return (
      <main className="uc-main-page">
        <PageHeader title="Booking not found" />
        <Link to="/bookings" className="uc-action">
          Back to bookings
        </Link>
      </main>
    );
  function act(action) {
    setError("");
    try {
      changeBooking(id, action, note);
    } catch (err) {
      setError(err.message);
    }
  }
  const canCancel =
    isUpcoming(b) &&
    ((b.requestedBy === currentUserId && b.status === "PENDING") ||
      (canApprove(role) && b.status === "APPROVED"));
  const reviewing = canApprove(role) && b.status === "PENDING" && isUpcoming(b);
  return (
    <main className="uc-main-page">
      <PageHeader
        title="A closer look at your booking."
        subtitle={`Booking reference ${b.id}`}
        action={
          <Link className="uc-action" to="/bookings">
            ← My bookings
          </Link>
        }
      />
      <PreviewNotice />
      <div className="uc-two-panels">
        <section className="uc-panel">
          <div className="uc-panel-title">
            <h3>{resourceFor(demoAssets, b.assetId)?.name}</h3>
            <StatusBadge status={b.status} />
          </div>
          <dl className="uc-detail-list">
            <div>
              <dt>Date</dt>
              <dd>{humanDate(b.date)}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>
                {b.startTime}–{b.endTime}
              </dd>
            </div>
            <div>
              <dt>Requested by</dt>
              <dd>{userName(b.requestedBy)}</dd>
            </div>
            <div>
              <dt>Purpose</dt>
              <dd>{b.purpose}</dd>
            </div>
            <div>
              <dt>Review note</dt>
              <dd>{b.note || "—"}</dd>
            </div>
          </dl>
        </section>
        <section className="uc-panel">
          <span className="uc-eyebrow">AVAILABLE ACTIONS</span>
          <h3>Manage this request</h3>
          <p className="uc-muted">
            All actions below are demo-only. Actual authorization, booking
            conflicts and cancellations must be handled by the API.
          </p>
          <AlertText>{error}</AlertText>
          {reviewing && (
            <label className="uc-wf-form uc-wf-review-note">
              Review note
              <textarea
                rows="3"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional feedback to requester"
              />
            </label>
          )}
          <div className="uc-flex-actions">
            {canCancel && (
              <button
                type="button"
                className="uc-action"
                onClick={() => act("cancel")}
              >
                Cancel booking
              </button>
            )}
            {reviewing && (
              <>
                <button
                  type="button"
                  className="uc-action uc-action-primary"
                  onClick={() => act("approve")}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="uc-action"
                  onClick={() => act("reject")}
                >
                  Reject
                </button>
              </>
            )}
            {!canCancel && !reviewing && (
              <span className="uc-muted">
                No actions available for this booking and preview role.
              </span>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
export function BookingApprovals() {
  const { assets: demoAssets, bookings, role, changeBooking } = useWorkspace();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const pending = bookings.filter((b) => b.status === "PENDING");
  function act(id, action) {
    try {
      setError("");
      changeBooking(id, action, note);
      setNote("");
    } catch (err) {
      setError(err.message);
    }
  }
  if (!canApprove(role))
    return (
      <main className="uc-main-page">
        <PageHeader
          title="Approval workspace"
          subtitle="Supervisor perspective"
        />
        <PreviewNotice />
        <EmptyTable
          title="Permission denied in this role preview"
          body="Choose Supervisor in the demo role selector to preview booking decisions. Real permissions must come from the backend."
        />
      </main>
    );
  return (
    <main className="uc-main-page">
      <PageHeader
        title="Every request, thoughtfully reviewed."
        subtitle="Confirm bookings and help people make the most of shared resources."
      />
      <PreviewNotice />
      <AlertText>{error}</AlertText>
      {pending.length === 0 ? (
        <EmptyTable
          title="All caught up"
          body="No pending booking requests need review."
        />
      ) : (
        <div className="uc-wf-card-stack">
          {pending.map((b) => (
            <article className="uc-panel uc-wf-review" key={b.id}>
              <div className="uc-panel-title">
                <div>
                  <span className="uc-eyebrow">BOOKING REQUEST</span>
                  <h3>{resourceFor(demoAssets, b.assetId)?.name}</h3>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <p className="uc-muted">
                {bookingCell(b)} · Requested by {userName(b.requestedBy)}
              </p>
              <p>{b.purpose}</p>
              <div className="uc-flex-actions">
                <button
                  type="button"
                  className="uc-action uc-action-primary"
                  onClick={() => act(b.id, "approve")}
                  disabled={!isUpcoming(b)}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="uc-action"
                  onClick={() => act(b.id, "reject")}
                  disabled={!isUpcoming(b)}
                >
                  Reject
                </button>
                <Link
                  className="uc-action"
                  to={`/bookings/${encodeURIComponent(b.id)}`}
                >
                  View details
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
      <label className="uc-wf-form uc-wf-review-note">
        Optional note for the next decision
        <textarea
          rows="2"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
    </main>
  );
}
