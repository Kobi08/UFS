import test from "node:test";
import assert from "node:assert/strict";
import { verifyAssetImage, MAX_ASSET_IMAGE_BYTES } from "../utils/assetImageStorage.js";

const tinyPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9o6P1kEAAAAASUVORK5CYII=",
    "base64"
);
test("accepts recognized PNG bytes, including content-type params", () => {
    assert.equal(verifyAssetImage(tinyPng, "image/png; charset=binary"), "image/png");
});
test("rejects disguised, unsupported and oversized images", () => {
    assert.throws(() => verifyAssetImage(Buffer.from("hello"), "image/png"),
        error => error.code === "INVALID_IMAGE_DATA" && error.statusCode === 400);
    assert.throws(() => verifyAssetImage(tinyPng, "image/svg+xml"),
        error => error.code === "INVALID_IMAGE_TYPE" && error.statusCode === 415);
    assert.throws(() => verifyAssetImage(Buffer.alloc(MAX_ASSET_IMAGE_BYTES + 1), "image/png"),
        error => error.code === "IMAGE_TOO_LARGE" && error.statusCode === 413);
});
