import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createApiClient } from "../src/services/apiClient.js";
import { updateAsset, updateAssetStatus } from "../src/services/assetsApi.js";

test("metadata edit calls existing Bearer-protected PATCH endpoint", async () => {
    let req;
    const client = createApiClient({
        token: "test-bearer",
        fetcher: async (url, options) => {
            req = { url, options };
            return {
                ok: true, status: 200,
                text: async () => JSON.stringify({
                    data: { id: "asset-id", name: "Updated oscilloscope" }
                })
            };
        }
    });
    const changes = { name: "Updated oscilloscope", description: null };
    const result = await updateAsset(client, "asset-id", changes);
    assert.equal(result.name, "Updated oscilloscope");
    assert.equal(req.url, "/api/v1/assets/asset-id");
    assert.equal(req.options.method, "PATCH");
    assert.equal(req.options.headers.Authorization, "Bearer test-bearer");
    assert.deepEqual(JSON.parse(req.options.body), changes);
});
test("status PATCH uses separate status route with single field", async () => {
    let req;
    const client = createApiClient({
        token: "test-bearer",
        fetcher: async (url, options) => {
            req = { url, options };
            return {
                ok: true, status: 200,
                text: async () => JSON.stringify({
                    data: { id: "asset-id", operationalStatus: "UNAVAILABLE" }
                })
            };
        }
    });
    const result = await updateAssetStatus(client, "asset-id", "UNAVAILABLE");
    assert.equal(result.operationalStatus, "UNAVAILABLE");
    assert.equal(req.url, "/api/v1/assets/asset-id/status");
    assert.equal(req.options.method, "PATCH");
    assert.deepEqual(JSON.parse(req.options.body), { operationalStatus: "UNAVAILABLE" });
});
test("original premium edit layout and demo flow remain intact", () => {
    const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
    const live = read("../src/pages/LiveAssetWorkflow.jsx");
    const routes = read("../src/app/Routes.jsx");
    const demo = read("../src/pages/AssetForm.jsx");
    assert.match(routes, /live={<LiveAssetEditForm \/>}/);
    assert.match(routes, /<AssetForm \/>/);
    assert.match(live, /export function LiveAssetEditForm/);
    assert.match(live, /className="uc-two-panels"/);
    assert.match(live, /className="uc-wf-form"/);
    assert.match(live, /<Field label="Asset name"/);
    assert.match(live, /<Field label="Asset code"/);
    assert.match(live, /<AssetArtwork asset={displayAsset}/);
    assert.match(live, /"Confirm retirement"/);
    assert.match(live, /updateAssetStatus\(request, id, selected\)/);
    assert.match(live, /updateAsset\(request, asset.id, changes\)/);
    assert.match(demo, /className="uc-two-panels"/);
});
