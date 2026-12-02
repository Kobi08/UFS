import { isDemo } from "../app/config.js";
import { Link } from "react-router";
import UiIcon from "./UiIcon.jsx";
import AssetPhoto from "./AssetPhoto.jsx";
import { labelStatus } from "../utils/format.js";

export function PageHeader({
  eyebrow = "FACULTY OF ENGINEERING / WORKSPACE",
  title,
  subtitle,
  action,
}) {
  return (
    <header className="uc-page-head">
      <div>
        <span className="uc-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action && <div className="uc-head-action">{action}</div>}
    </header>
  );
}
export function PreviewNotice() {
  return (
    <div className="uc-preview-note" role="note">
      <UiIcon name="alert" size={16} />
      <span>
        {isDemo
          ? "DEMO · Browser-local simulated records. No database changes."
          : "LIVE · Authenticated server data. Unavailable capabilities are explicitly marked."}
      </span>
    </div>
  );
}
export function StatusBadge({ status }) {
  return (
    <span
      className={
        "uc-state-badge uc-state-" + status.toLowerCase().replaceAll("_", "-")
      }
    >
      {labelStatus(status)}
    </span>
  );
}
export function EmptyState({
  title = "Nothing here yet",
  body = "New records will appear here.",
  action,
}) {
  return (
    <div className="uc-empty-panel">
      <UiIcon name="box" size={42} />
      <h3>{title}</h3>
      <p>{body}</p>
      {action}
    </div>
  );
}
export function AssetArtwork({ asset }) {
  return (
    <div
      className="uc-resource-art"
      style={{
        "--art-hue-a": asset.hue1 ?? 200,
        "--art-hue-b": asset.hue2 ?? 320,
      }}
    >
      <AssetPhoto asset={asset} />
      <div className="uc-art-orb">
        <UiIcon
          name={
            String(asset.category ?? "").toLowerCase().includes("fabrication")
              ? "layers"
              : String(asset.category ?? "").toLowerCase().includes("measurement")
                ? "chart"
                : "box"
          }
          size={56}
        />
      </div>
      <span className="uc-art-deco uc-art-deco-a" />
      <span className="uc-art-deco uc-art-deco-b" />
    </div>
  );
}
export function ActionLink({ to, children, primary = false }) {
  return (
    <Link
      className={"uc-action" + (primary ? " uc-action-primary" : "")}
      to={to}
    >
      {children}
    </Link>
  );
}
