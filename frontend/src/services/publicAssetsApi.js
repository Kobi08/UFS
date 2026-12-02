/** The QR identifier is for lookup only; never use it as an auth credential. */
export async function fetchPublicAsset(request, qrToken, signal) {
  const result = await request(
    "/api/v1/public/assets/" + encodeURIComponent(qrToken),
    { authenticate: false, signal }
  );
  if (!result?.data || typeof result.data.name !== "string" ||
      typeof result.data.assetCode !== "string" ||
      typeof result.data.operationalStatus !== "string") {
    throw Error("Unexpected public asset response.");
  }
  // Only these fields can be displayed on the anonymous page.
  return {
    name: result.data.name,
    assetCode: result.data.assetCode,
    operationalStatus: result.data.operationalStatus,
  };
}
export function makeQrAssetUrl(qrToken, origin) {
  const base = new URL(origin);
  if (!["http:", "https:"].includes(base.protocol) ||
      base.username || base.password || base.search || base.hash ||
      base.pathname !== "/" || !base.hostname) {
    throw Error("Use a trusted http(s) app origin, like http://192.168.1.8:5173");
  }
  return new URL("/public/assets/" + encodeURIComponent(qrToken), base.origin).href;
}
