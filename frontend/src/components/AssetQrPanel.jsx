import { useMemo, useState } from "react";
import QRCode from "./QRCode.jsx";
import UiIcon from "./UiIcon.jsx";
import { makeQrAssetUrl } from "../services/publicAssetsApi.js";
import "../pages/QrAsset.css";

export default function AssetQrPanel({ asset }) {
  const [origin, setOrigin] = useState(() => window.location.origin);
  const [copied, setCopied] = useState(false);
  const url = useMemo(() => {
    try { return makeQrAssetUrl(asset.qrToken, origin.trim()); }
    catch { return ""; }
  }, [asset.qrToken, origin]);
  const localOnly = Boolean(url) && ["localhost", "127.0.0.1", "[::1]"]
    .includes(new URL(url).hostname);
  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <section className="uc-panel uc-qr-panel" aria-label="Asset QR identification">
      <span className="uc-eyebrow">ASSET IDENTIFICATION / QR LABEL</span>
      <h3>Scan to identify this resource.</h3>
      <p className="uc-muted">
        Print a label for the equipment. Scan it with a phone camera to
        see the current asset identity and status, without signing in.
      </p>
      <div className="uc-qr-print-sheet">
        <div className="uc-qr-label-heading">UNICORE · RESOURCE IDENTIFICATION</div>
        <div className="uc-qr-code-frame">
          {url ? <QRCode value={url} /> : <p>Enter a valid app address.</p>}
        </div>
        <strong>{asset.name}</strong>
        <span>{asset.assetCode}</span>
        <small>Scan for current information</small>
      </div>
      <div className="uc-qr-only-screen">
        <label className="uc-qr-origin-label">
          <span>App address encoded into the QR</span>
          <input type="url" value={origin}
            onChange={event => { setOrigin(event.target.value); setCopied(false); }}
            spellCheck={false}
            maxLength={160}
            placeholder="http://192.168.1.8:5173"
            aria-describedby="uc-qr-origin-hint"
          />
        </label>
        <p className="uc-muted" id="uc-qr-origin-hint">
          When scanning from a phone, use your laptop's network address
          (not localhost). Keep both devices on the same network.
        </p>
        {localOnly && (
          <p className="uc-qr-warning" role="note">
            This QR currently uses localhost, which only works on this computer.
            Change the address to your laptop's LAN IP before scanning.
          </p>
        )}
        {url ? (
          <a className="uc-qr-url" href={url} target="_blank" rel="noreferrer">
            {url}
          </a>
        ) : <p className="uc-qr-warning" role="alert">Enter a valid http(s) app address.</p>}
        <div className="uc-flex-actions">
          <button className="uc-action uc-action-primary" type="button"
            disabled={!url || localOnly} onClick={() => window.print()}>
            <UiIcon name="printer" size={17} /> Print QR label
          </button>
          <button className="uc-action" type="button" disabled={!url}
            onClick={copy}>
            <UiIcon name="copy" size={17} /> {copied ? "Copied" : "Copy QR link"}
          </button>
        </div>
      </div>
    </section>
  );
}
