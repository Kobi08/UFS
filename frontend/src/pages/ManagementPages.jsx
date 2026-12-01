import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useWorkspace, canManage, DEMO_ROLES } from "../demo/WorkspaceState.js";
import {
  PageHeader,
  PreviewNotice,
  EmptyState,
} from "../components/PremiumUI.jsx";
import { Field } from "../components/FormFields.jsx";
import { ErrorNotice, StatusPage, Dialog } from "../components/States.jsx";
const names = {
  locations: "Locations",
  categories: "Categories",
  people: "People",
};
export function ManagementDirectory({ kind }) {
  const w = useWorkspace();
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState(null);
  const [error, setError] = useState(null);
  if (!canManage(w.role)) return <StatusPage type="403" />;
  const admin = w.role === "ADMINISTRATOR";
  const records = w[kind].filter((r) =>
    (r.name + " " + (r.email || ""))
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <main className="uc-main-page">
      <PageHeader
        title={`${names[kind]}, thoughtfully connected.`}
        subtitle={
          kind === "locations"
            ? "A clear home for every resource."
            : kind === "categories"
              ? "Consistent definitions make discovery effortless."
              : "The people who keep your workspace moving."
        }
        action={
          admin && (
            <Link className="uc-action uc-action-primary" to={`/${kind}/new`}>
              Add {kind === "people" ? "person" : kind.slice(0, -1)}
            </Link>
          )
        }
      />
      <PreviewNotice />
      <label className="uc-wf-search">
        Search {names[kind].toLowerCase()}
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      {error && <ErrorNotice error={error} />}
      <div className="uc-resource-grid uc-management-grid">
        {records.map((r) => (
          <article className="uc-panel" key={r.id}>
            <span className="uc-eyebrow">
              {kind === "people"
                ? r.role
                : kind === "locations"
                  ? w.locations.find((l) => l.id === r.parentId)?.name ||
                    "ROOT LOCATION"
                  : "CATEGORY"}
            </span>
            <h3>{r.name}</h3>
            <p className="uc-muted">
              {kind === "people"
                ? `${r.email} · ${r.status}`
                : kind === "locations"
                  ? `${w.assets.filter((a) => a.locationId === r.id).length} resources · ${w.locations.filter((l) => l.parentId === r.id).length} child locations`
                  : `${w.assets.filter((a) => a.categoryId === r.id).length} resources · ${r.fields.length} custom properties`}
            </p>
            {kind === "categories" && (
              <p>
                {r.fields
                  .map((f) => f.label + (f.required ? " *" : ""))
                  .join(" · ") || "Standard asset fields"}
              </p>
            )}
            <div className="uc-flex-actions">
              {admin && (
                <>
                  <Link className="uc-action" to={`/${kind}/${r.id}/edit`}>
                    Edit
                  </Link>
                  {kind !== "people" && (
                    <button className="uc-action" onClick={() => setPending(r)}>
                      Archive
                    </button>
                  )}
                </>
              )}
              {kind === "categories" && (
                <Link
                  className="uc-action"
                  to={`/categories/${r.id}/properties`}
                >
                  Properties
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
      {!records.length && (
        <EmptyState
          title={search ? "No matching records" : "Nothing here yet"}
          body="Try another search or add a record."
        />
      )}
      {!admin && (
        <p className="uc-muted">
          Asset managers can inspect these records. Administrators manage
          definitions and people.
        </p>
      )}
      {pending && (
        <Dialog title="Archive this record?" onClose={() => setPending(null)}>
          <p>
            {pending.name} will be removed from this demo. Records with resource
            or child-location dependencies cannot be archived.
          </p>
          <button
            className="uc-action"
            onClick={() => {
              try {
                w.archiveRecord(kind, pending.id);
                setPending(null);
              } catch (e) {
                setError(e);
                setPending(null);
              }
            }}
          >
            Confirm archive
          </button>
        </Dialog>
      )}
    </main>
  );
}
export function RecordForm({ kind }) {
  const { id } = useParams();
  const w = useWorkspace(),
    navigate = useNavigate();
  const original = w[kind].find((r) => r.id === id);
  const [form, setForm] = useState(
    () =>
      original || {
        name: "",
        parentId: "",
        email: "",
        role: "STANDARD_USER",
        status: "ACTIVE",
        fields: [],
      },
  );
  const [error, setError] = useState(null);
  if (w.role !== "ADMINISTRATOR") return <StatusPage type="403" />;
  if (id && !original) return <StatusPage />;
  const change = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  function submit(e) {
    e.preventDefault();
    try {
      w.saveRecord(kind, form);
      navigate("/" + kind);
    } catch (e) {
      setError(e);
    }
  }
  return (
    <main className="uc-main-page">
      <PageHeader
        title={`${id ? "Edit" : "Add"} ${kind === "people" ? "person" : kind === "categories" ? "category" : "location"}.`}
        action={
          <Link to={"/" + kind} className="uc-action">
            ← {names[kind]}
          </Link>
        }
      />
      <PreviewNotice />
      <section className="uc-panel uc-form-panel">
        <form className="uc-wf-form" onSubmit={submit}>
          <Field
            label="Name"
            value={form.name}
            onChange={(v) => change("name", v)}
            minLength={2}
            maxLength={100}
          />
          {kind === "locations" && (
            <Field
              label="Parent location"
              required={false}
              value={form.parentId}
              onChange={(v) => change("parentId", v)}
              options={[
                { value: "", label: "Root location" },
                ...w.locations
                  .filter((l) => l.id !== id)
                  .map((l) => ({ value: l.id, label: l.name })),
              ]}
            />
          )}{" "}
          {kind === "people" && (
            <>
              <Field
                label="Email"
                type="email"
                value={form.email}
                onChange={(v) => change("email", v)}
              />
              <Field
                label="Role"
                value={form.role}
                onChange={(v) => change("role", v)}
                options={DEMO_ROLES}
              />
              <Field
                label="Account status"
                value={form.status}
                onChange={(v) => change("status", v)}
                options={["ACTIVE", "INACTIVE"]}
              />
              <p className="uc-muted">
                Demo directory only. This creates no credentials, invitation or
                database account.
              </p>
            </>
          )}
          {error && <ErrorNotice error={error} />}
          <button className="uc-action uc-action-primary">
            Save {kind === "people" ? "person" : "record"}
          </button>
        </form>
      </section>
    </main>
  );
}
export function CustomProperties() {
  const { id } = useParams();
  const w = useWorkspace();
  const category = w.categories.find((c) => c.id === id);
  const [form, setForm] = useState({
    label: "",
    key: "",
    type: "text",
    required: false,
  });
  const [error, setError] = useState(null);
  if (!category) return <StatusPage />;
  if (!canManage(w.role)) return <StatusPage type="403" />;
  const change = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  return (
    <main className="uc-main-page">
      <PageHeader
        title={`${category.name} properties.`}
        subtitle="Stable definitions preserve existing asset data."
        action={
          <Link to="/categories" className="uc-action">
            ← Categories
          </Link>
        }
      />
      <PreviewNotice />
      <div className="uc-two-panels">
        <section className="uc-panel">
          <h3>Current properties</h3>
          {category.fields.map((f) => (
            <div className="uc-list-row" key={f.key}>
              <div>
                <strong>
                  {f.label}
                  {f.required ? " *" : ""}
                </strong>
                <small>
                  {f.key} · {f.type}
                </small>
              </div>
            </div>
          ))}
          {!category.fields.length && (
            <EmptyState
              title="Standard fields only"
              body="Add a definition to show it automatically on asset forms."
            />
          )}
        </section>
        {w.role === "ADMINISTRATOR" && (
          <section className="uc-panel">
            <h3>Add a property</h3>
            <form
              className="uc-wf-form"
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  w.addProperty(id, form);
                  setForm({
                    label: "",
                    key: "",
                    type: "text",
                    required: false,
                  });
                  setError(null);
                } catch (e) {
                  setError(e);
                }
              }}
            >
              <Field
                label="Display label"
                value={form.label}
                onChange={(v) => change("label", v)}
              />
              <Field
                label="Stable key"
                value={form.key}
                onChange={(v) => change("key", v)}
                pattern="[a-zA-Z][a-zA-Z0-9_]*"
              />
              <Field
                label="Type"
                value={form.type}
                onChange={(v) => change("type", v)}
                options={["text", "number"]}
              />
              <label className="uc-checkbox">
                <input
                  type="checkbox"
                  checked={form.required}
                  onChange={(e) => change("required", e.target.checked)}
                />{" "}
                Required on future asset saves
              </label>
              {error && <ErrorNotice error={error} />}
              <button className="uc-action uc-action-primary">
                Add property
              </button>
            </form>
          </section>
        )}
      </div>
    </main>
  );
}
export function OrganizationSettings() {
  const w = useWorkspace();
  const [form, setForm] = useState(w.organization);
  const [error, setError] = useState(null);
  if (!canManage(w.role)) return <StatusPage type="403" />;
  return (
    <main className="uc-main-page">
      <PageHeader title="One organization. Shared purpose." />
      <PreviewNotice />
      <section className="uc-panel uc-form-panel">
        <form
          className="uc-wf-form"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              w.saveOrganization(form);
              setError(null);
            } catch (e) {
              setError(e);
            }
          }}
        >
          <Field
            label="Organization name"
            value={form.name}
            onChange={(v) => setForm({ ...form, name: v })}
            disabled={w.role !== "ADMINISTRATOR"}
          />
          <Field
            label="Organization type"
            value={form.type}
            onChange={(v) => setForm({ ...form, type: v })}
            disabled={w.role !== "ADMINISTRATOR"}
          />
          <Field
            label="Description"
            type="textarea"
            value={form.description}
            required={false}
            onChange={(v) => setForm({ ...form, description: v })}
            disabled={w.role !== "ADMINISTRATOR"}
          />
          {error && <ErrorNotice error={error} />}
          <button
            className="uc-action uc-action-primary"
            disabled={w.role !== "ADMINISTRATOR"}
          >
            Save organization
          </button>
        </form>
      </section>
    </main>
  );
}
