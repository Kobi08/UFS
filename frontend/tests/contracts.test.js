import test from "node:test";
import assert from "node:assert/strict";
import { createApiClient, ApiError } from "../src/services/apiClient.js";
import * as auth from "../src/services/authApi.js";
import { fetchAssets } from "../src/services/assetsApi.js";
import { pendingServices } from "../src/services/capabilities.js";
const response = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
test("API sends bearer and body, parses the auth envelope", async () => {
  let received;
  const client = createApiClient({
    baseUrl: "https://example.test",
    token: "synthetic-test-token",
    fetcher: async (url, options) => {
      received = { url, options };
      return response({ data: { ok: true } });
    },
  });
  assert.deepEqual(
    await client("/api/v1/example", { method: "POST", body: { x: 1 } }),
    { data: { ok: true } },
  );
  assert.equal(received.url, "https://example.test/api/v1/example");
  assert.equal(
    received.options.headers.Authorization,
    "Bearer synthetic-test-token",
  );
  assert.equal(received.options.body, '{"x":1}');
});
test("Login never sends the prior token and validates the actual contract", async () => {
  const client = createApiClient({
    token: "old-test-token",
    fetcher: async (url, options) => {
      assert.equal(url, "/api/v1/auth/login");
      assert.equal(options.headers.Authorization, undefined);
      return response({
        data: {
          accessToken: "synthetic",
          tokenType: "Bearer",
          expiresIn: 900,
          user: { id: "u" },
        },
      });
    },
  });
  assert.equal(
    (
      await auth.login(client, {
        email: "test@example.test",
        password: "not-a-real-password",
      })
    ).expiresIn,
    900,
  );
  await assert.rejects(
    () => auth.login(async () => ({ data: {} })),
    /Unexpected login/,
  );
});
test("current user requires organization and role", async () => {
  await assert.rejects(
    () => auth.currentUser(async () => ({ data: { id: "u" } })),
    /Unexpected/,
  );
  const profile = {
    id: "u",
    activeOrganization: { id: "org", role: "STANDARD_USER" },
  };
  assert.equal(
    await auth.currentUser(async () => ({ data: profile })),
    profile,
  );
});
test("HTTP statuses preserve errors; only authenticated 401 expires session", async () => {
  for (const status of [401, 403, 404, 409, 422, 500]) {
    let expired = false;
    const client = createApiClient({
      onUnauthorized: () => (expired = true),
      fetcher: async () =>
        response(
          {
            error: {
              code: "TEST",
              message: "Expected error",
              fields: { name: "Required" },
            },
          },
          status,
        ),
    });
    await assert.rejects(
      () => client("/x"),
      (error) =>
        error instanceof ApiError &&
        error.status === status &&
        error.fields.name === "Required",
    );
    assert.equal(expired, status === 401);
  }
});
test("failed login does not trigger session expiry", async () => {
  let expired = false;
  const client = createApiClient({
    onUnauthorized: () => (expired = true),
    fetcher: async () => response({}, 401),
  });
  await assert.rejects(() => auth.login(client, {}));
  assert.equal(expired, false);
});
test("abort propagates without turning into network error", async () => {
  const client = createApiClient({
    fetcher: async () => {
      throw new DOMException("Aborted", "AbortError");
    },
  });
  await assert.rejects(() => client("/x"), { name: "AbortError" });
});
test("network and malformed server responses do not return fallback records", async () => {
  await assert.rejects(
    () =>
      createApiClient({
        fetcher: async () => {
          throw Error("offline");
        },
      })("/x"),
    { code: "NETWORK_ERROR" },
  );
  await assert.rejects(
    () =>
      createApiClient({ fetcher: async () => new Response("<html/>") })("/x"),
    { code: "INVALID_RESPONSE" },
  );
});
test("asset list preserves server metadata and cancellation signal", async () => {
  const signal = new AbortController().signal;
  const result = await fetchAssets(
    async (path, opts) => {
      assert.match(path, /page=2/);
      assert.match(path, /search=scope/);
      assert.equal(opts.signal, signal);
      return { data: [], meta: { page: 2, total: 0, totalPages: 0 } };
    },
    { page: 2, search: "scope", signal },
  );
  assert.equal(result.meta.page, 2);
  await assert.rejects(
    () => fetchAssets(async () => ({ data: {} })),
    /Unexpected/,
  );
});
test("unimplemented adapters fail explicitly", async () => {
  for (const service of Object.values(pendingServices))
    for (const operation of Object.values(service))
      await assert.rejects(operation, { status: 501, code: "NOT_IMPLEMENTED" });
});
