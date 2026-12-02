/** Live asset API: every request uses the authenticated client's Bearer token. */
export async function fetchAssets(
  request, { page = 1, limit = 10, search = "", status = "", categoryId = "", locationId = "", signal } = {},
) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (search.trim()) query.set("search", search.trim());
  if (status) query.set("status", status);
  if (categoryId) query.set("categoryId", categoryId);
  if (locationId) query.set("locationId", locationId);
  const result = await request("/api/v1/assets?" + query.toString(), { signal });
  if (!Array.isArray(result?.data) || !result.meta)
    throw Error("Unexpected asset API response.");
  return result;
}
export async function fetchAssetById(request, id, signal) {
  const result = await request("/api/v1/assets/" + encodeURIComponent(id), { signal });
  if (!result?.data?.id) throw Error("Unexpected asset details response.");
  return result.data;
}
export async function fetchAssetOptions(request, signal) {
  const result = await request("/api/v1/assets/options", { signal });
  if (!Array.isArray(result?.data?.categories) ||
      !Array.isArray(result?.data?.locations))
    throw Error("Unexpected category/location response.");
  return result.data;
}
export async function createAsset(request, data) {
  const result = await request("/api/v1/assets", { method: "POST", body: data });
  if (!result?.data?.id) throw Error("Unexpected asset registration response.");
  return result.data;
}
