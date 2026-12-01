/** main a6fc626: source-wired placeholder, not a working inventory endpoint. */
export async function fetchAssets(
  request,
  { page = 1, limit = 10, search = "", signal } = {},
) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (search.trim()) query.set("search", search.trim());
  const result = await request(`/api/v1/assets?${query}`, { signal });
  if (!Array.isArray(result?.data) || !result.meta)
    throw Error("Unexpected asset API response.");
  return result;
}
