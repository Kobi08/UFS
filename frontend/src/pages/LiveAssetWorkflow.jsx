import { useCallback, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useAuth } from "../contexts/AuthContext.js";
import { useRequest } from "../hooks/useRequest.js";
import { Field } from "../components/FormFields.jsx";
import {
  createAsset, fetchAssetById, fetchAssetOptions
} from "../services/assetsApi.js";
import {
  PageHeader, PreviewNotice, StatusBadge, AssetArtwork
} from "../components/PremiumUI.jsx";
import { Loading, ErrorNotice, EmptyState } from "../components/States.jsx";
import "./Workflows.css";
import "./AssetDirectory.css";

const statuses = [
  "OPERATIONAL", "UNDER_MAINTENANCE", "UNAVAILABLE", "RETIRED"
];

export function LiveAssetForm() {
  const { request } = useAuth();
  const navigate = useNavigate();
  const loader = useCallback(
    (signal) => fetchAssetOptions(request, signal), [request],
  );
  const { data: options, error: optionsError, loading, slow, retry } = useRequest(loader);
  const [form, setForm] = useState({
    name: "", assetCode: "", categoryId: "", locationId: "",
    operationalStatus: "OPERATIONAL", description: "",
    manufacturer: "", model: "", serialNumber: ""
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const change = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setError(null);
    setSaving(true);
    const data = {
      name: form.name.trim(),
      assetCode: form.assetCode.trim(),
      categoryId: form.categoryId,
      locationId: form.locationId,
      operationalStatus: form.operationalStatus,
    };
    for (const field of ["description", "manufacturer", "model", "serialNumber"]) {
      const value = form[field].trim();
      if (value) data[field] = value;
    }
    try {
      const asset = await createAsset(request, data);
      navigate("/assets/" + encodeURIComponent(asset.id), { replace: true });
    } catch (cause) {
      setError(cause);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="uc-main-page">
      <PageHeader
        title="Give your resource a home."
        subtitle="Clear details make shared equipment easier to find and care for."
        action={<Link className="uc-action" to="/assets">← Directory</Link>}
      />
      <PreviewNotice />
      {loading ? <Loading slow={slow} /> : optionsError ? (
        <ErrorNotice error={optionsError} retry={retry} />
      ) : (
        <div className="uc-two-panels">
          <section className="uc-panel">
            {!options.categories.length || !options.locations.length ? (
              <EmptyState
                title="Your organization needs reference records"
                body="Create or seed a category and a location before registering assets."
              />
            ) : (
              <form className="uc-wf-form" onSubmit={submit}>
                <Field
                  label="Asset name"
                  value={form.name}
                  onChange={(value) => change("name", value)}
                  minLength={2}
                  maxLength={120}
                />
                <Field
                  label="Asset code"
                  value={form.assetCode}
                  onChange={(value) => change("assetCode", value)}
                  minLength={3}
                  maxLength={50}
                  pattern="[A-Za-z0-9][A-Za-z0-9._-]*"
                  title="Letters, numbers, dots, underscores or hyphens; start with a letter or number."
                />
                <div className="uc-wf-form-grid">
                  <Field
                    label="Category"
                    value={form.categoryId}
                    onChange={(value) => change("categoryId", value)}
                    options={[
                      { value: "", label: "Choose a category" },
                      ...options.categories.map((c) => ({ value: c.id, label: c.name })),
                    ]}
                  />
                  <Field
                    label="Location"
                    value={form.locationId}
                    onChange={(value) => change("locationId", value)}
                    options={[
                      { value: "", label: "Choose a location" },
                      ...options.locations.map((l) => ({ value: l.id, label: l.name })),
                    ]}
                  />
                </div>
                <Field
                  label="Status"
                  value={form.operationalStatus}
                  onChange={(value) => change("operationalStatus", value)}
                  options={statuses}
                />
                <Field
                  label="Description"
                  type="textarea"
                  value={form.description}
                  onChange={(value) => change("description", value)}
                  maxLength={1000}
                  required={false}
                  rows={4}
                />
                <div className="uc-wf-form-grid">
                  <Field
                    label="Manufacturer (optional)"
                    required={false}
                    maxLength={120}
                    value={form.manufacturer}
                    onChange={(value) => change("manufacturer", value)}
                  />
                  <Field
                    label="Model (optional)"
                    required={false}
                    maxLength={120}
                    value={form.model}
                    onChange={(value) => change("model", value)}
                  />
                </div>
                <Field
                  label="Serial number (optional)"
                  required={false}
                  maxLength={120}
                  value={form.serialNumber}
                  onChange={(value) => change("serialNumber", value)}
                />
                {error && <ErrorNotice error={error} />}
                <button type="submit" className="uc-action uc-action-primary" disabled={saving}>
                  {saving ? "Saving asset…" : "Save asset"}
                </button>
              </form>
            )}
          </section>
          <aside className="uc-panel">
            <span className="uc-eyebrow">A CONNECTED INVENTORY</span>
            <h3>One record. Every workflow.</h3>
            <p className="uc-muted">
              Your resource details, status, category and location are saved
              to your organization's PostgreSQL inventory.
            </p>
            <p className="uc-muted">
              Booking, maintenance and category-specific properties are
              demonstrated separately until their live APIs are available.
            </p>
          </aside>
        </div>
      )}
    </main>
  );
}

export function LiveAssetDetails() {
  const { request } = useAuth();
  const { id } = useParams();
  const loader = useCallback(
    (signal) => fetchAssetById(request, id, signal), [request, id],
  );
  const { data: asset, error, loading, slow, retry } = useRequest(loader);

  if (loading) {
    return <main className="uc-main-page"><Loading slow={slow} /></main>;
  }
  if (error) {
    return (
      <main className="uc-main-page">
        <PageHeader title="Resource details" subtitle="Live inventory" />
        <ErrorNotice error={error} retry={retry} />
        <Link className="uc-action" to="/assets">← Directory</Link>
      </main>
    );
  }
  if (!asset) return null;

  const categoryName = asset.category?.name || "Uncategorized";
  const locationName = asset.location?.name || "Unassigned";
  const displayAsset = { ...asset, category: categoryName, location: locationName };

  return (
    <main className="uc-main-page">
      <PageHeader
        title={asset.name}
        subtitle={asset.assetCode + " · " + locationName}
        action={<Link className="uc-action" to="/assets">← Directory</Link>}
      />
      <PreviewNotice />
      <div className="uc-two-panels uc-detail-panels">
        <section className="uc-panel">
          <AssetArtwork asset={displayAsset} />
          <div className="uc-panel-title">
            <h3>Resource overview</h3>
            <StatusBadge status={asset.operationalStatus} />
          </div>
          <p className="uc-muted">{asset.description || "No description has been added."}</p>
          <div className="uc-flex-actions">
            <span className="uc-action uc-action-disabled" aria-disabled="true">
              Booking · demo only
            </span>
            <span className="uc-action uc-action-disabled" aria-disabled="true">
              Maintenance · demo only
            </span>
          </div>
        </section>
        <section className="uc-panel">
          <span className="uc-eyebrow">INVENTORY DETAILS</span>
          <h3>Everything in one place</h3>
          <dl className="uc-detail-list">
            {[
              ["Asset code", asset.assetCode],
              ["Category", categoryName],
              ["Location", locationName],
              ["Operational status", <StatusBadge status={asset.operationalStatus} />],
              ["Manufacturer", asset.manufacturer || "—"],
              ["Model", asset.model || "—"],
              ["Serial number", asset.serialNumber || "—"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="uc-muted">
            Live asset identity and details are verified by the API.
            Editing and public QR lookup will become available with their backend endpoints.
          </p>
        </section>
      </div>
    </main>
  );
}
