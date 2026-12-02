import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import { createAssetController } from "../controller/asset.controller.js";
import { createAssetService } from "../service/asset.service.js";
import { validateParams } from "../midleware/validateParams.middleware.js";
import { publicQrParamsSchema } from "../validation/asset.validation.js";
import { errorHandler } from "../midleware/error.middleware.js";

const TOKEN = "12345678-1234-4234-8234-123456789abc";
const privateRecord = {
    id: "internal-id", organizationId: "private-org",
    name: "Digital oscilloscope", assetCode: "LAB-OSC-001",
    operationalStatus: "UNAVAILABLE", serialNumber: "do-not-show",
    imageFileName: "private.jpg", qrToken: TOKEN, description: "internal note"
};
function makeApp() {
    const calls = [];
    const service = createAssetService({
        assetRepository: {
            async findPublicByQrToken({ qrToken }) {
                calls.push(qrToken);
                return qrToken === TOKEN ? privateRecord : null;
            }
        },
        categoryRepository: {}, locationRepository: {}
    });
    const controller = createAssetController({ assetService: service });
    const app = express();
    // Deliberately NO authentication middleware for public identification.
    app.get("/api/v1/public/assets/:qrToken",
        validateParams(publicQrParamsSchema), controller.getPublicAssetByQrToken);
    app.use(errorHandler);
    return { app, calls };
}
test("anonymous QR lookup returns only name, code and current status", async () => {
    const { app, calls } = makeApp();
    const response = await request(app).get("/api/v1/public/assets/" + TOKEN).expect(200);
    assert.deepEqual(response.body, {
        data: {
            name: "Digital oscilloscope",
            assetCode: "LAB-OSC-001",
            operationalStatus: "UNAVAILABLE"
        }
    });
    assert.deepEqual(calls, [TOKEN]);
    assert.equal(response.headers["cache-control"], "no-store");
    assert.equal(response.headers["x-content-type-options"], "nosniff");
    assert.ok(!JSON.stringify(response.body).includes("private"));
});
test("unknown QR token does not reveal existence or private fields", async () => {
    const { app } = makeApp();
    const response = await request(app).get(
        "/api/v1/public/assets/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
    ).expect(404);
    assert.equal(response.body.error.code, "ASSET_NOT_FOUND");
});
test("malformed or non-UUID QR is rejected without any DB query", async () => {
    const { app, calls } = makeApp();
    await request(app).get("/api/v1/public/assets/bad-token").expect(400);
    await request(app).get("/api/v1/public/assets/not-an-asset-id").expect(400);
    assert.equal(calls.length, 0);
});
