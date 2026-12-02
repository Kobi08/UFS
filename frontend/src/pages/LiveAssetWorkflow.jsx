import { useCallback, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { useAuth } from "../contexts/AuthContext.js";
import { useRequest } from "../hooks/useRequest.js";
import { Field } from "../components/FormFields.jsx";
import {
  createAsset, fetchAssetById, fetchAssetOptions,
  uploadAssetImage, validateImageFile
} from "../services/assetsApi.js";
import {
  PageHeader, PreviewNotice, StatusBadge, AssetArtwork, EmptyState
} from "../components/PremiumUI.jsx";
import { Loading, ErrorNotice } from "../components/States.jsx";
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
  const [photo, setPhoto] = useState(null);
  const [photoError, setPhotoError] = useState("");
  function choosePhoto(file) {
    try {
      if (file) validateImageFile(file);
      setPhoto(file || null);
      setPhotoError("");
    } catch (cause) {
      setPhoto(null);
      setPhotoError(cause.message);
    }
  }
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
      let imageWarning = null;
      if (photo) {
        try {
          await uploadAssetImage(request, asset.id, photo);
        } catch (cause) {
          imageWarning = "Asset saved successfully, but photo upload failed: " + cause.message;
        }
      }
      navigate("/assets/" + encodeURIComponent(asset.id), {
        replace: true, state: imageWarning ? { imageWarning } : null
      });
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
                <label>
                  Asset photo (optional)
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => choosePhoto(event.target.files?.[0])}
                    aria-describedby="uc-photo-hint"
                  />
                </label>
                <p className="uc-muted" id="uc-photo-hint">
                  One photo per asset · JPEG, PNG or WebP · Maximum 3 MB.
                </p>
                {photo && <p className="uc-muted">Selected: {photo.name}</p>}
                {photoError && <ErrorNotice error={new Error(photoError)} />}
                {error && <ErrorNotice error={error} />}
                <button type="submit" className="uc-action uc-action-primary" disabled={saving || !!photoError}>
                  {saving ? "Saving resource and photo…" : "Save asset"}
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
  const { request, user } = useAuth();
  const { id } = useParams();
  const { state } = useLocation();
  const canUploadImage = ["ASSET_MANAGER", "ADMINISTRATOR"].includes(
    user?.activeOrganization?.role
  );
  const [photo, setPhoto] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [photoSuccess, setPhotoSuccess] = useState("");

  const loader = useCallback(
    (signal) => fetchAssetById(request, id, signal), [request, id],
  );
  const { data: asset, error, loading, slow, retry } = useRequest(loader);

  async function savePhoto(event) {
    event.preventDefault();
    if (!photo || uploading) return;
    setPhotoError("");
    setPhotoSuccess("");
    setUploading(true);
    try {
      await uploadAssetImage(request, id, photo);
      setPhotoSuccess("Asset photo saved. The directory will display it after refresh.");
      setPhoto(null);
      retry();
    } catch (cause) {
      setPhotoError(cause.message);
    } finally {
      setUploading(false);
    }
  }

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
          {state?.imageWarning && <ErrorNotice error={new Error(state.imageWarning)} />}
          {canUploadImage && (
            <form className="uc-wf-form" onSubmit={savePhoto}>
              <label>
                {asset.imageMimeType ? "Replace asset photo" : "Add asset photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    setPhotoError("");
                    setPhotoSuccess("");
                    if (!file) return setPhoto(null);
                    try {
                      validateImageFile(file);
                      setPhoto(file);
                    } catch (cause) {
                      setPhoto(null);
                      setPhotoError(cause.message);
                    }
                  }}
                />
              </label>
              <p className="uc-muted">JPEG, PNG or WebP · Maximum 3 MB · One image per asset.</p>
              {photoError && <ErrorNotice error={new Error(photoError)} />}
              {photoSuccess && <p role="status" className="uc-muted">{photoSuccess}</p>}
              <button className="uc-action uc-action-primary"
                type="submit" disabled={!photo || uploading}>
                {uploading ? "Uploading photo…" : (asset.imageMimeType ? "Replace photo" : "Upload photo")}
              </button>
            </form>
          )}
          <p className="uc-muted">
            Live asset identity, photos and details are protected by your
            organization's authenticated API. Editing and public QR lookup
            require separate backend endpoints.
          </p>
        </section>
      </div>
    </main>
  );
}
