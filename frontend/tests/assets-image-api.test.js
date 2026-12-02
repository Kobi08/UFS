import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createApiClient } from "../src/services/apiClient.js";
import {
    validateImageFile, uploadAssetImage, fetchAssetImage
} from "../src/services/assetsApi.js";

test("asset photo request uses Bearer auth and raw binary, never JSON.stringify", async () => {
    let captured;
    const photo = new Blob([new Uint8Array([137, 80, 78, 71])], { type: "image/png" });
    const request = createApiClient({
        token: "test-token",
        fetcher: async (url, options) => {
            captured = { url, options };
            return {
                ok: true, status: 200,
                text: async () => JSON.stringify({
                    data: { id: "some-uuid", imageMimeType: "image/png" }
                })
            };
        }
    });
    const data = await uploadAssetImage(request, "some-uuid", photo);
    assert.equal(data.imageMimeType, "image/png");
    assert.equal(captured.url, "/api/v1/assets/some-uuid/image");
    assert.equal(captured.options.headers.Authorization, "Bearer test-token");
    assert.equal(captured.options.headers["Content-Type"], "image/png");
    assert.equal(captured.options.body, photo);
});

test("protected image download accepts a binary blob", async () => {
    const photo = new Blob([new Uint8Array([137, 80, 78, 71])], { type: "image/png" });
    let captured;
    const request = createApiClient({
        token: "photo-token",
        fetcher: async (url, opts) => {
            captured = { url, opts };
            return { ok: true, status: 200, blob: async () => photo };
        }
    });
    const result = await fetchAssetImage(request, "asset-uuid");
    assert.equal(result, photo);
    assert.equal(captured.opts.headers.Authorization, "Bearer photo-token");
    assert.match(captured.opts.headers.Accept, /image\/png/);
});

test("oversized or unsupported image types fail before network upload", () => {
    assert.throws(() => validateImageFile({ size: 5, type: "image/svg+xml" }), /JPEG/);
    assert.throws(() => validateImageFile({ size: 4 * 1024 * 1024, type: "image/png" }), /3 MB/);
});

test("premium Grid/Table/Stack and original artwork still own the image frame", () => {
    const get = path => readFileSync(new URL(path, import.meta.url), "utf8");
    const art = get("../src/components/PremiumUI.jsx");
    const css = get("../src/pages/AssetDirectory.css");
    const directory = get("../src/pages/AssetDirectory.jsx");
    const live = get("../src/pages/LiveAssetWorkflow.jsx");
    assert.match(art, /<AssetPhoto asset=\{asset\} \/>/);
    assert.match(css, /\.uc-resource-art \.uc-resource-photo/);
    assert.match(directory, /\["grid", "table", "stack"\]/);
    assert.match(directory, /uc-table-resource/);
    assert.match(live, /uploadAssetImage/);
    assert.match(live, /className="uc-two-panels"/);
});

test("asset photo selection uses original premium actions, never browser default chooser UI", () => {
    const get = path => readFileSync(new URL(path, import.meta.url), "utf8");
    const picker = get("../src/components/AssetPhotoPicker.jsx");
    const css = get("../src/components/AssetPhotoPicker.css");
    const live = get("../src/pages/LiveAssetWorkflow.jsx");
    assert.match(live, /<AssetPhotoPicker/);
    assert.equal((live.match(/<AssetPhotoPicker/g) || []).length, 2);
    assert.doesNotMatch(live, /<input\s+type="file"/);
    assert.match(picker, /className=\{"uc-action uc-photo-picker-trigger"/);
    assert.match(picker, /type="file"/);
    assert.match(picker, /aria-label=\{existing \?/);
    assert.match(picker, /"Change selection"/);
    assert.match(picker, /"Choose replacement"/);
    assert.match(picker, /onChange\(null\)/);
    assert.match(css, /var\(--cardS\)/);
    assert.match(css, /var\(--ink\)/);
    assert.match(css, /:focus-within/);
    assert.match(css, /opacity: 0/);
    assert.match(live, /className="uc-action uc-action-primary"/);
});
