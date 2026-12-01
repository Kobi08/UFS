export async function login(request, credentials) {
  const { data } = await request("/api/v1/auth/login", {
    method: "POST",
    body: credentials,
    authenticate: false,
  });
  if (
    typeof data?.accessToken !== "string" ||
    data.tokenType !== "Bearer" ||
    !Number.isFinite(data.expiresIn) ||
    data.expiresIn <= 0
  )
    throw Error("Unexpected login response.");
  return data;
}
export async function currentUser(request, signal) {
  const { data } = await request("/api/v1/auth/me", { signal });
  if (
    !data?.id ||
    !data?.activeOrganization?.id ||
    !data.activeOrganization.role
  )
    throw Error("Unexpected current-user response.");
  return data;
}
export const logout = (request) =>
  request("/api/v1/auth/logout", { method: "POST" });
