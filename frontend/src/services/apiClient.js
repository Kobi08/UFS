export class ApiError extends Error {
  constructor(message, status = 0, code = "NETWORK_ERROR", fields = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}
/** Transport has no global token: each authenticated client belongs to one session. */
export function createApiClient({
  baseUrl = "",
  token = "",
  onUnauthorized = () => {},
  fetcher = globalThis.fetch,
} = {}) {
  return async function request(
    path,
    { method = "GET", body, signal, authenticate = true } = {},
  ) {
    let response;
    try {
      response = await fetcher(`${baseUrl}${path}`, {
        method,
        signal,
        headers: {
          Accept: "application/json",
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          ...(authenticate && token
            ? { Authorization: `Bearer ${token}` }
            : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch (error) {
      if (error.name === "AbortError") throw error;
      throw new ApiError(
        "Cannot reach the server. Check your connection and try again.",
      );
    }
    const text = await response.text();
    let payload;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = null;
    }
    if (!response.ok) {
      if (response.status === 401 && authenticate) onUnauthorized();
      throw new ApiError(
        payload?.error?.message || `Request failed (HTTP ${response.status}).`,
        response.status,
        payload?.error?.code || "HTTP_ERROR",
        payload?.error?.fields || {},
      );
    }
    if (response.status !== 204 && !payload)
      throw new ApiError(
        "The server returned an unreadable response.",
        response.status,
        "INVALID_RESPONSE",
      );
    return payload;
  };
}
