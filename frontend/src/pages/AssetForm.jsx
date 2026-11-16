import { useState } from "react";
import { Link, useParams, useNavigate } from "react-router";
import { useWorkspace, canManage } from "../demo/WorkspaceState.js";
import { PageHeader, PreviewNotice } from "../components/PremiumUI.jsx";
import { Field } from "../components/FormFields.jsx";
import { ErrorNotice, StatusPage } from "../components/States.jsx";
export default function AssetForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { assets, locations, categories, saveAsset, role } = useWorkspace();
  const original = assets.find((a) => a.id === id);
  const [form, setForm] = useState(
    () =>
      original || {
        name: "",
        assetCode: "",
        locationId: locations[0]?.id || "",
        categoryId: categories[0]?.id || "",
        operationalStatus: "OPERATIONAL",
        description: "",
        properties: {},
      },
  );
  const [error, setError] = useState(null);
  if (!canManage(role)) return <StatusPage type="403" />;
  if (id && !original) return <StatusPage />;
  const change = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const category = categories.find((c) => c.id === form.categoryId);
  function submit(e) {
    e.preventDefault();
    try {
      const next = saveAsset(form);
      navigate(`/assets/${next}`);
    } catch (e) {
      setError(e);
    }
  }
  return (
    <main className="uc-main-page">
      <PageHeader
        title={id ? "Refine your resource." : "Give your resource a home."}
        subtitle="Clear details make shared equipment easier to find and care for."
        action={
          <Link className="uc-action" to="/assets">
            ← Directory
          </Link>
        }
      />
      <PreviewNotice />
      <div className="uc-two-panels">
        <section className="uc-panel">
          <form className="uc-wf-form" onSubmit={submit}>
            <Field
              label="Asset name"
              value={form.name}
              onChange={(v) => change("name", v)}
              minLength={2}
              maxLength={100}
            />
            <Field
              label="Asset code"
              value={form.assetCode}
              onChange={(v) => change("assetCode", v)}
              maxLength={50}
            />
            <div className="uc-wf-form-grid">
              <Field
                label="Category"
                value={form.categoryId}
                onChange={(v) => change("categoryId", v)}
                options={categories.map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
              />
              <Field
                label="Location"
                value={form.locationId}
                onChange={(v) => change("locationId", v)}
                options={locations.map((l) => ({ value: l.id, label: l.name }))}
              />
            </div>
            <Field
              label="Status"
              value={form.operationalStatus}
              onChange={(v) => change("operationalStatus", v)}
              options={[
                "OPERATIONAL",
                "UNDER_MAINTENANCE",
                "UNAVAILABLE",
                "RETIRED",
              ]}
            />
            <Field
              label="Description"
              type="textarea"
              value={form.description}
              onChange={(v) => change("description", v)}
              maxLength={1500}
              required={false}
            />
            {category?.fields.map((f) => (
              <Field
                key={f.key}
                label={f.label}
                type={f.type}
                required={f.required}
                value={form.properties[f.key] || ""}
                onChange={(v) =>
                  change("properties", { ...form.properties, [f.key]: v })
                }
              />
            ))}
            {error && <ErrorNotice error={error} />}
            <button className="uc-action uc-action-primary">Save asset</button>
          </form>
        </section>
        <aside className="uc-panel">
          <span className="uc-eyebrow">A CONNECTED INVENTORY</span>
          <h3>One record. Every workflow.</h3>
          <p className="uc-muted">
            Bookings, maintenance and public previews refer to the same stable
            resource ID. Category properties appear automatically.
          </p>
          <p className="uc-muted">
            An open repair prevents a resource from being marked operational.
            Changing status does not silently cancel existing bookings.
          </p>
        </aside>
      </div>
    </main>
  );
}
