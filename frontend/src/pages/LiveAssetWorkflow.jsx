import { useCallback, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { useAuth } from "../contexts/AuthContext.js";
import { useRequest } from "../hooks/useRequest.js";
import { Field } from "../components/FormFields.jsx";
import AssetPhotoPicker from "../components/AssetPhotoPicker.jsx";
import UiIcon from "../components/UiIcon.jsx";
import AssetQrPanel from "../components/AssetQrPanel.jsx";
import {
  createAsset, fetchAssetById, fetchAssetOptions,
  uploadAssetImage, validateImageFile, updateAsset, updateAssetStatus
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
                <AssetPhotoPicker
                  value={photo}
                  onChange={choosePhoto}
                  disabled={saving}
                  label="Asset photo"
                />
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
  const [nextStatus, setNextStatus] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [statusSuccess, setStatusSuccess] = useState("");
  const [confirmRetirement, setConfirmRetirement] = useState(false);


  const loader = useCallback(
    (signal) => fetchAssetById(request, id, signal), [request, id],
  );
  const { data: asset, error, loading, slow, retry } = useRequest(loader);


  async function saveStatus(event) {
    event.preventDefault();
    if (!asset || updatingStatus) return;
    const selected = nextStatus || asset.operationalStatus;
    if (selected === asset.operationalStatus) return;
    if (selected === "RETIRED" && !confirmRetirement) {
      setConfirmRetirement(true);
      return;
    }
    setUpdatingStatus(true);
    setStatusError("");
    setStatusSuccess("");
    try {
      await updateAssetStatus(request, id, selected);
      setNextStatus("");
      setConfirmRetirement(false);
      setStatusSuccess("Operational status saved.");
      retry();
    } catch (cause) {
      setStatusError(cause.message);
      setConfirmRetirement(false);
    } finally {
      setUpdatingStatus(false);
    }
  }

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
          {canUploadImage && (
            <section aria-label="Asset management">
              <div className="uc-flex-actions">
                <Link className="uc-action" to={"/assets/" + encodeURIComponent(asset.id) + "/edit"}>
                  <UiIcon name="settings" size={17} /> Edit asset
                </Link>
              </div>
              <form className="uc-wf-form" onSubmit={saveStatus}>
                <span className="uc-eyebrow">OPERATIONAL STATUS</span>
                <Field
                  label="Change status"
                  value={nextStatus || asset.operationalStatus}
                  onChange={(value) => {
                    setNextStatus(value);
                    setConfirmRetirement(false);
                    setStatusError("");
                    setStatusSuccess("");
                  }}
                  options={statuses.map((s) => ({ value: s, label: s.replaceAll("_", " ") }))}
                  disabled={asset.operationalStatus === "RETIRED" || updatingStatus}
                />
                {asset.operationalStatus === "RETIRED" ? (
                  <p className="uc-muted" role="note">
                    This asset has been permanently retired. Its record remains available.
                  </p>
                ) : (
                  <>
                    {(nextStatus === "RETIRED") && (
                      <p className="uc-muted" role="note">
                        Retirement is permanent. The asset stays in history and cannot
                        return to operational service.
                      </p>
                    )}
                    {confirmRetirement && (
                      <p className="uc-muted" role="alert">
                        Confirm retirement to permanently withdraw this asset from service.
                      </p>
                    )}
                    {statusError && <ErrorNotice error={new Error(statusError)} />}
                    {statusSuccess && <p role="status" className="uc-muted">{statusSuccess}</p>}
                    <button
                      className="uc-action uc-action-primary"
                      type="submit"
                      disabled={updatingStatus ||
                        !nextStatus || nextStatus === asset.operationalStatus}
                    >
                      {updatingStatus ? "Saving status…" :
                        nextStatus === "RETIRED" && confirmRetirement
                          ? "Confirm retirement"
                          : nextStatus === "RETIRED" ? "Continue to retirement"
                            : "Save status"}
                    </button>
                  </>
                )}
              </form>
            </section>
          )}
          {state?.editSuccess && <p role="status" className="uc-muted">{state.editSuccess}</p>}
          {state?.imageWarning && <ErrorNotice error={new Error(state.imageWarning)} />}
          {canUploadImage && (
            <form className="uc-wf-form" onSubmit={savePhoto}>
              <AssetPhotoPicker
                label="Asset photo"
                value={photo}
                existing={Boolean(asset.imageMimeType)}
                disabled={uploading}
                onChange={(file) => {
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
              {photoError && <ErrorNotice error={new Error(photoError)} />}
              {photoSuccess && <p role="status" className="uc-muted">{photoSuccess}</p>}
              <button className="uc-action uc-action-primary"
                type="submit" disabled={!photo || uploading}>
                <UiIcon name="upload" size={17} />
                {uploading
                  ? "Saving photo…"
                  : (asset.imageMimeType ? "Replace photo" : "Upload photo")}
              </button>
            </form>
          )}
          <p className="uc-muted">
            Editing and private photos remain protected by your
            organization's authenticated API.
          </p>
        </section>
      </div>
      <AssetQrPanel asset={asset} />
    </main>
  );
}


/**
 * Live metadata editing follows the original UniCore AssetForm page structure.
 * The demo AssetForm remains unchanged. Status is changed only on asset details.
 */
export function LiveAssetEditForm() {
  const { id } = useParams();
  const { request } = useAuth();
  const loader = useCallback(async (signal) => {
    const [asset, options] = await Promise.all([
      fetchAssetById(request, id, signal),
      fetchAssetOptions(request, signal)
    ]);
    return { asset, options };
  }, [request, id]);
  const { data, loading, slow, error, retry } = useRequest(loader);

  if (loading) {
    return <main className="uc-main-page"><Loading slow={slow} /></main>;
  }
  if (error) {
    return (
      <main className="uc-main-page">
        <PageHeader title="Refine your resource." subtitle="Live asset editing" />
        <ErrorNotice error={error} retry={retry} />
        <Link className="uc-action" to="/assets">← Directory</Link>
      </main>
    );
  }
  if (!data?.asset) return null;
  return (
    <LoadedAssetEdit
      key={data.asset.id} asset={data.asset} options={data.options}
      request={request}
    />
  );
}

function LoadedAssetEdit({ asset, options, request }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => ({
    name: asset.name,
    assetCode: asset.assetCode,
    categoryId: asset.categoryId,
    locationId: asset.locationId,
    description: asset.description ?? "",
    manufacturer: asset.manufacturer ?? "",
    model: asset.model ?? "",
    serialNumber: asset.serialNumber ?? ""
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const change = (key, value) => setForm(prev => ({ ...prev, [key]: value }));
  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setError(null);
    const changes = {};
    for (const key of ["name", "assetCode", "categoryId", "locationId"]) {
      if (form[key] !== asset[key]) changes[key] = form[key].trim();
    }
    for (const key of ["description", "manufacturer", "model", "serialNumber"]) {
      const current = asset[key] ?? "";
      const next = form[key].trim();
      if (current !== next) changes[key] = next || null;
    }
    if (!Object.keys(changes).length) {
      navigate("/assets/" + encodeURIComponent(asset.id));
      return;
    }
    setSaving(true);
    try {
      await updateAsset(request, asset.id, changes);
      navigate("/assets/" + encodeURIComponent(asset.id), {
        replace: true, state: { editSuccess: "Asset changes saved." }
      });
    } catch (cause) {
      setError(cause);
    } finally {
      setSaving(false);
    }
  }
  const displayAsset = {
    ...asset, category: asset.category?.name || "Uncategorized",
    location: asset.location?.name || "Unassigned"
  };
  return (
    <main className="uc-main-page">
      <PageHeader
        title="Refine your resource."
        subtitle="Update the record without changing its identity or photo."
        action={<Link className="uc-action"
          to={"/assets/" + encodeURIComponent(asset.id)}>← Asset details</Link>}
      />
      <PreviewNotice />
      <div className="uc-two-panels">
        <section className="uc-panel">
          <form className="uc-wf-form" onSubmit={submit}>
            <Field label="Asset name" value={form.name}
              onChange={value => change("name", value)} minLength={2} maxLength={120} />
            <Field label="Asset code" value={form.assetCode}
              onChange={value => change("assetCode", value)} minLength={3}
              maxLength={50} pattern="[A-Za-z0-9][A-Za-z0-9._-]*" />
            <div className="uc-wf-form-grid">
              <Field label="Category" value={form.categoryId}
                onChange={value => change("categoryId", value)}
                options={options.categories.map(c => ({ value: c.id, label: c.name }))} />
              <Field label="Location" value={form.locationId}
                onChange={value => change("locationId", value)}
                options={options.locations.map(l => ({ value: l.id, label: l.name }))} />
            </div>
            <Field label="Description" type="textarea" required={false}
              value={form.description} onChange={value => change("description", value)}
              maxLength={1000} rows={4} />
            <div className="uc-wf-form-grid">
              <Field label="Manufacturer (optional)" required={false}
                value={form.manufacturer} onChange={value => change("manufacturer", value)}
                maxLength={120} />
              <Field label="Model (optional)" required={false}
                value={form.model} onChange={value => change("model", value)}
                maxLength={120} />
            </div>
            <Field label="Serial number (optional)" required={false}
              value={form.serialNumber} onChange={value => change("serialNumber", value)}
              maxLength={120} />
            {error && <ErrorNotice error={error} />}
            <button className="uc-action uc-action-primary" type="submit" disabled={saving}>
              {saving ? "Saving changes…" : "Save changes"}
            </button>
          </form>
        </section>
        <aside className="uc-panel">
          <AssetArtwork asset={displayAsset} />
          <span className="uc-eyebrow">A CONNECTED INVENTORY</span>
          <h3>One record. Every workflow.</h3>
          <p className="uc-muted">
            This update keeps the existing asset ID, QR identifier,
            photograph and operational status.
          </p>
          <p className="uc-muted">
            To change operational status or replace the photo, return to the
            asset details page. Retirement permanently withdraws an asset.
          </p>
          <StatusBadge status={asset.operationalStatus} />
        </aside>
      </div>
    </main>
  );
}
