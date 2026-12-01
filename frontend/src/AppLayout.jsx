import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import UiIcon from "./components/UiIcon.jsx";
import { useWorkspace, DEMO_ROLES } from "./demo/WorkspaceState.js";
import { useAuth } from "./contexts/AuthContext.js";
import { isDemo } from "./app/config.js";
import { visibleNavigation } from "./app/navigation.js";
import AppRoutes from "./app/Routes.jsx";
import { Dialog, Connectivity, ErrorNotice } from "./components/States.jsx";
import "./AppLayout.css";
import "./pages/Workflows.css";
import "./pages/AssetDirectory.css";
import "./styles/completion.css";
export default function AppLayout() {
  const [open, setOpen] = useState(false),
    [palette, setPalette] = useState(false),
    [query, setQuery] = useState(""),
    [reset, setReset] = useState(false),
    [error, setError] = useState(null);
  const {
    role,
    setRole,
    resetDemo,
    notice,
    closeNotice,
    assets,
    organization,
  } = useWorkspace();
  const { user, signOut } = useAuth();
  const navigate = useNavigate(),
    location = useLocation();
  const items = visibleNavigation(role, isDemo);
  useEffect(() => {
    const key = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((v) => !v);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const sidebar = document.querySelector(".uc-app-sidebar");
    const controls = () =>
      Array.from(sidebar.querySelectorAll("a,button,select")).filter(
        (el) => !el.disabled,
      );
    controls()[0]?.focus();
    const key = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key === "Tab") {
        const list = controls();
        if (e.shiftKey && document.activeElement === list[0]) {
          e.preventDefault();
          list.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === list.at(-1)) {
          e.preventDefault();
          list[0]?.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, [open]);
  useEffect(() => {
    document.title =
      "UniCore · " + (location.pathname.split("/")[1] || "Workspace");
    document.getElementById("uc-page-content")?.focus();
  }, [location.pathname]);
  const results = [
    ...items.map((n) => ({ name: n.label, to: n.to })),
    ...assets.map((a) => ({ name: a.name, to: "/assets/" + a.id })),
  ]
    .filter((n) => n.name.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 12);
  async function logout() {
    try {
      await signOut();
      navigate("/login");
    } catch (e) {
      setError(e);
    }
  }
  return (
    <div className="uc-app-layout">
      <a className="uc-skip-link" href="#uc-page-content">
        Skip to content
      </a>
      <aside
        className={"uc-app-sidebar" + (open ? " uc-sidebar-open" : "")}
        aria-label="UniCore sidebar"
      >
        <Link
          className="uc-sidebar-brand"
          to="/dashboard"
          onClick={() => setOpen(false)}
        >
          <span className="uc-brand-mark" />
          UniCore<small>WORKSPACE</small>
        </Link>
        <div className="uc-workspace-card">
          <div className="uc-workspace-avatar">UC</div>
          <div>
            <strong>{organization.name}</strong>
            <small>
              {isDemo ? "Demonstration workspace" : "Authenticated workspace"}
            </small>
          </div>
        </div>
        <nav aria-label="Primary navigation">
          {["Workspace", "Manage", "Account"].map((group) => {
            const links = items.filter((i) => i.group === group);
            return links.length ? (
              <div className="uc-sidebar-group" key={group}>
                <span className="uc-sidebar-label">{group}</span>
                {links.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      "uc-sidebar-link" + (isActive ? " active" : "")
                    }
                  >
                    <UiIcon name={item.icon} size={19} />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            ) : null;
          })}
        </nav>
        <div className="uc-sidebar-footer">
          {isDemo && (
            <div className="uc-wf-role">
              <span className="uc-demo-tag">DEMO · NOT AUTHORIZATION</span>
              <label>
                Preview perspective
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  {DEMO_ROLES.map((r) => (
                    <option value={r} key={r}>
                      {r.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" onClick={() => setReset(true)}>
                Reset demo records
              </button>
            </div>
          )}
          <p>
            {user?.name} · {role.replaceAll("_", " ")}
          </p>
          <button className="uc-action" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>
      {open && (
        <button
          className="uc-sidebar-scrim"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="uc-app-frame">
        <header className="uc-app-topbar">
          <button
            className="uc-menu-toggle"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <UiIcon name={open ? "close" : "menu"} size={22} />
          </button>
          <span className="uc-breadcrumb">
            Workspace <span>/</span>{" "}
            {location.pathname.split("/")[1] || "Overview"}
          </span>
          <div className="uc-topbar-right">
            <button
              className="uc-action"
              onClick={() => setPalette(true)}
              aria-label="Search pages and resources"
            >
              Search <kbd>⌘/Ctrl K</kbd>
            </button>
            <Link
              className="uc-topbar-avatar"
              to="/profile"
              aria-label="My profile"
            >
              {user?.name?.slice(0, 2).toUpperCase()}
            </Link>
          </div>
        </header>
        <Connectivity />
        {error && <ErrorNotice error={error} />}
        <div id="uc-page-content" tabIndex={-1}>
          <AppRoutes />
        </div>
      </div>
      <nav className="uc-mobile-nav" aria-label="Mobile navigation">
        {items.slice(0, 4).map((i) => (
          <Link key={i.to} to={i.to}>
            <UiIcon name={i.icon} />
            <span>{i.label}</span>
          </Link>
        ))}
        <button onClick={() => setOpen(true)}>
          <UiIcon name="menu" />
          <span>More</span>
        </button>
      </nav>
      {notice && (
        <div className="uc-wf-toast" role="status">
          <UiIcon name="check" size={19} />
          <span>{notice}</span>
          <button aria-label="Dismiss notification" onClick={closeNotice}>
            ×
          </button>
        </div>
      )}
      {palette && (
        <Dialog title="Find your next step" onClose={() => setPalette(false)}>
          <input
            aria-label="Search pages or resources"
            className="uc-command-input"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages or resources…"
          />
          <div className="uc-command-list">
            {results.map((r) => (
              <button
                className="uc-action"
                key={r.to}
                onClick={() => {
                  setPalette(false);
                  setOpen(false);
                  navigate(r.to);
                }}
              >
                {r.name} →
              </button>
            ))}
            {!results.length && <p>No matching pages or resources.</p>}
          </div>
        </Dialog>
      )}
      {reset && (
        <Dialog title="Reset demo workspace?" onClose={() => setReset(false)}>
          <p>
            This removes your browser-local demo changes. Server data is never
            affected.
          </p>
          <button
            className="uc-action"
            onClick={() => {
              resetDemo();
              setReset(false);
              navigate("/dashboard");
            }}
          >
            Reset sample records
          </button>
        </Dialog>
      )}
    </div>
  );
}
