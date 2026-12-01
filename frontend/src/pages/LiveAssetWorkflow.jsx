import { useCallback, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useAuth } from "../contexts/AuthContext.js";
import { useRequest } from "../hooks/useRequest.js";
import {
  createAsset, fetchAssetById, fetchAssetOptions
} from "../services/assetsApi.js";
import {
  PageHeader, PreviewNotice, StatusBadge
} from "../components/PremiumUI.jsx";
import { Loading, ErrorNotice } from "../components/States.jsx";

const fields = [
  ["assetCode", "Asset code", true],
  ["name", "Asset name", true],
  ["description", "Description", false],
  ["manufacturer", "Manufacturer", false],
  ["model", "Model", false],
  ["serialNumber", "Serial number", false],
];

export function LiveAssetForm() {
  const { request } = useAuth();
  const navigate = useNavigate();
  const load = useCallback(signal => fetchAssetOptions(request, signal), [request]);
  const { data: options, error: optionsError, loading, slow, retry } = useRequest(load);
  const [form, setForm] = useState({
    assetCode: "", name: "", description: "", manufacturer: "",
    model: "", serialNumber: "", categoryId: "", locationId: "",
    operationalStatus: "OPERATIONAL"
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  function change(key, value) { setForm(current => ({ ...current, [key]: value })); }
  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    const data = {
      assetCode: form.assetCode.trim(),
      name: form.name.trim(),
      categoryId: form.categoryId,
      locationId: form.locationId,
      operationalStatus: form.operationalStatus
    };
    for (const key of ["description", "manufacturer", "model", "serialNumber"]) {
      if (form[key].trim()) data[key] = form[key].trim();
    }
    try {
      const asset = await createAsset(request, data);
      navigate("/assets/" + asset.id, { replace: true });
    } catch (cause) {
      setError(cause);
    } finally {
      setSaving(false);
    }
  }
  return (
    <main className="uc-main-page">
      <PageHeader title="Register an asset" subtitle="Live · Save a real asset to PostgreSQL"
        action={<Link className="uc-action" to="/assets">Back to assets</Link>} />
      <PreviewNotice />
      {loading ? <Loading slow={slow} /> : optionsError ?
        <ErrorNotice error={optionsError} retry={retry} /> : (
        <section className="uc-panel">
          {!options.categories.length || !options.locations.length ? (
            <p role="status">No categories or locations are configured for your organization.
              Ask the database team to seed those reference records first.</p>
          ) : (
            <form onSubmit={submit} style={{ display: "grid", gap: "1rem", maxWidth: "640px" }}>
              {fields.map(([key, label, required]) => (
                <label key={key} style={{ display: "grid", gap: ".35rem" }}>
                  <span>{label}{required ? " *" : ""}</span>
                  <input className="uc-input" value={form[key]}
                    required={required}
                    maxLength={key === "description" ? 1000 : key === "assetCode" ? 50 : 120}
                    minLength={required ? (key === "assetCode" ? 3 : 2) : undefined}
                    onChange={event => change(key, event.target.value)} />
                </label>
              ))}
              <label style={{ display: "grid", gap: ".35rem" }}>
                Category *
                <select className="uc-input" value={form.categoryId} required
                  onChange={event => change("categoryId", event.target.value)}>
                  <option value="">Select category</option>
                  {options.categories.map(c => <option value={c.id} key={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label style={{ display: "grid", gap: ".35rem" }}>
                Location *
                <select className="uc-input" value={form.locationId} required
                  onChange={event => change("locationId", event.target.value)}>
                  <option value="">Select location</option>
                  {options.locations.map(l => <option value={l.id} key={l.id}>{l.name}</option>)}
                </select>
              </label>
              <label style={{ display: "grid", gap: ".35rem" }}>
                Operational status *
                <select className="uc-input" value={form.operationalStatus}
                  onChange={event => change("operationalStatus", event.target.value)}>
                  {["OPERATIONAL", "UNAVAILABLE", "UNDER_MAINTENANCE", "RETIRED"]
                    .map(s => <option value={s} key={s}>{s.replaceAll("_", " ")}</option>)}
                </select>
              </label>
              {error && <ErrorNotice error={error} />}
              <button className="uc-action uc-action-primary" type="submit" disabled={saving}>
                {saving ? "Saving to PostgreSQL…" : "Register asset"}
              </button>
            </form>
          )}
        </section>
      )}
    </main>
  );
}

export function LiveAssetDetails() {
  const { request } = useAuth();
  const { id } = useParams();
  const load = useCallback(signal => fetchAssetById(request, id, signal), [request, id]);
  const { data: asset, error, loading, slow, retry } = useRequest(load);
  return (
    <main className="uc-main-page">
      <PageHeader title={asset?.name || "Asset details"} subtitle="Live · Retrieved from PostgreSQL"
        action={<Link className="uc-action" to="/assets">Back to assets</Link>} />
      <PreviewNotice />
      {loading ? <Loading slow={slow} /> : error ?
        <ErrorNotice error={error} retry={retry} /> : (
        <section className="uc-panel" style={{ maxWidth: "780px" }}>
          <StatusBadge status={asset.operationalStatus} />
          <dl style={{ display: "grid", gridTemplateColumns: "minmax(150px,1fr) 2fr", gap: "1rem", marginTop: "1.5rem" }}>
            {[
              ["Asset code", asset.assetCode], ["Name", asset.name],
              ["Category", asset.category?.name || asset.categoryId],
              ["Location", asset.location?.name || asset.locationId],
              ["Description", asset.description || "—"],
              ["Manufacturer", asset.manufacturer || "—"],
              ["Model", asset.model || "—"],
              ["Serial number", asset.serialNumber || "—"]
            ].map(([label, value]) => (
              <div key={label} style={{ display: "contents" }}>
                <dt>{label}</dt><dd style={{ margin: 0 }}>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="uc-wf-hint">Asset ID: {asset.id}</p>
        </section>
      )}
    </main>
  );
}
