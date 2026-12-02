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

export const MAX_ASSET_IMAGE_BYTES = 3 * 1024 * 1024;
export const ASSET_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function validateImageFile(file) {
  if (!file || !ASSET_IMAGE_TYPES.includes(file.type))
    throw Error("Choose a JPEG, PNG or WebP photo.");
  if (!file.size) throw Error("Choose a nonempty photo.");
  if (file.size > MAX_ASSET_IMAGE_BYTES) throw Error("Photo must be no larger than 3 MB.");
  return file;
}

export async function uploadAssetImage(request, id, file) {
  validateImageFile(file);
  const result = await request("/api/v1/assets/" + encodeURIComponent(id) + "/image", {
    method: "PUT", rawBody: file, contentType: file.type
  });
  if (!result?.data?.id || !result.data.imageMimeType)
    throw Error("Unexpected image upload response.");
  return result.data;
}

export function fetchAssetImage(request, id, signal) {
  return request("/api/v1/assets/" + encodeURIComponent(id) + "/image", {
    responseType: "blob", signal
  });
}


// These PATCH endpoints are distinct: asset metadata editing does not change status.
export async function updateAsset(request, id, data) {
  const result = await request("/api/v1/assets/" + encodeURIComponent(id), {
    method: "PATCH", body: data
  });
  if (!result?.data?.id) throw Error("Unexpected asset edit response.");
  return result.data;
}
export async function updateAssetStatus(request, id, operationalStatus) {
  const result = await request("/api/v1/assets/" + encodeURIComponent(id) + "/status", {
    method: "PATCH", body: { operationalStatus }
  });
  if (!result?.data?.id) throw Error("Unexpected asset status response.");
  return result.data;
}
