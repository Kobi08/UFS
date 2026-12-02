import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createApiClient } from "../src/services/apiClient.js";
import { fetchPublicAsset, makeQrAssetUrl } from "../src/services/publicAssetsApi.js";

test("QR URL uses the actual accessible frontend origin, not backend port", () => {
    const token = "12345678-1234-4234-8234-123456789abc";
    assert.equal(makeQrAssetUrl(token, "http://192.168.1.8:5173"),
        "http://192.168.1.8:5173/public/assets/" + token);
    assert.equal(makeQrAssetUrl(token, "https://unicore.example.test"),
        "https://unicore.example.test/public/assets/" + token);
    for (const bad of ["ftp://test.invalid", "https://user:secret@host.invalid",
        "https://test.invalid/path", "https://test.invalid?query=1"]) {
        assert.throws(() => makeQrAssetUrl(token, bad));
    }
});
test("anonymous QR scan never sends logged-in bearer token", async () => {
    let captured;
    const client = createApiClient({
        token: "secret-jwt",
        fetcher: async (url, options) => {
            captured = { url, options };
            return { ok: true, status: 200,
                text: async () => JSON.stringify({
                    data: {
                        name: "Oscilloscope", assetCode: "LAB-001",
                        operationalStatus: "OPERATIONAL",
                        organizationId: "leak", qrToken: "leak"
                    }
                })
            };
        }
    });
    const asset = await fetchPublicAsset(client, "qr-code");
    assert.equal(captured.url, "/api/v1/public/assets/qr-code");
    assert.equal(captured.options.headers.Authorization, undefined);
    assert.deepEqual(asset, {
        name: "Oscilloscope", assetCode: "LAB-001", operationalStatus: "OPERATIONAL"
    });
});
test("live scan page is outside Protected and uses the existing premium shell", () => {
    const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
    const main = read("../src/main.jsx");
    const route = read("../src/app/PublicRoute.jsx");
    const page = read("../src/pages/LivePublicAsset.jsx");
    const panel = read("../src/components/AssetQrPanel.jsx");
    const layout = read("../src/pages/LiveAssetWorkflow.jsx");
    const qr = read("../src/components/QRCode.jsx");
    assert.ok(main.indexOf('path="/public/assets/:id"') < main.indexOf('path="/*"'));
    assert.match(route, /isDemo/);
    assert.match(route, /LivePublicAsset/);
    assert.match(page, /className="uc-panel uc-qr-public-info"/);
    assert.match(page, /<StatusBadge status=\{asset.operationalStatus\}/);
    assert.match(panel, /<QRCode value=\{url\}/);
    assert.match(panel, /window.print\(\)/);
    assert.match(panel, /uc-qr-print-sheet/);
    assert.match(layout, /<AssetQrPanel asset=\{asset\}/);
    assert.match(qr, /qrcode-generator/);
});
