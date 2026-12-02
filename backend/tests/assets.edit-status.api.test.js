import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import { createAssetService } from "../service/asset.service.js";
import { createAssetController } from "../controller/asset.controller.js";
import { updateAssetBodySchema, updateAssetStatusBodySchema, assetIdParamsSchema } from "../validation/asset.validation.js";
import { validateBody } from "../midleware/validate.middleware.js";
import { validateParams } from "../midleware/validateParams.middleware.js";
import { requirePermission } from "../midleware/authorize.middleware.js";
import { errorHandler } from "../midleware/error.middleware.js";
import { PERMISSIONS, ROLES } from "../common/permissions.js";
import { DuplicateAssetCodeError } from "../common/asset.errors.js";

const ID = "33333333-3333-4333-8333-333333333333";
const CAT = "11111111-1111-4111-8111-111111111111";
const LOC = "22222222-2222-4222-8222-222222222222";
const ORG = "44444444-4444-4444-8444-444444444444";
const PATCH = "/assets/" + ID;
const STATUS = PATCH + "/status";
function makeApp({ role = ROLES.ASSET_MANAGER, organizationId = ORG,
    duplicate = false, stale = false } = {}) {
    const calls = [];
    let current = {
        id: ID, organizationId: ORG, name: "Oscilloscope", assetCode: "OSC-001",
        categoryId: CAT, locationId: LOC, operationalStatus: "OPERATIONAL",
        qrToken: "fixed-qr", imageMimeType: "image/png"
    };
    const assetRepository = {
        async findByIdInOrganization({ id, organizationId: org }) {
            return id === ID && org === ORG ? { ...current } : null;
        },
        async updateDetails({ id, organizationId: org, data }) {
            calls.push({ action: "details", org, data });
            if (duplicate) throw new DuplicateAssetCodeError();
            if (org !== ORG || id !== ID) return null;
            current = { ...current, ...data };
            return { ...current };
        },
        async updateOperationalStatus({ id, organizationId: org, expectedStatus,
            operationalStatus }) {
            calls.push({ action: "status", org, expectedStatus, operationalStatus });
            if (stale || id !== ID || org !== ORG ||
                current.operationalStatus !== expectedStatus) return null;
            current = { ...current, operationalStatus };
            return { ...current };
        }
    };
    const categoryRepository = {
        async findByIdInOrganization({ id, organizationId: org }) {
            return id === CAT && org === ORG ? { id } : null;
        }
    };
    const locationRepository = {
        async findByIdInOrganization({ id, organizationId: org }) {
            return id === LOC && org === ORG ? { id } : null;
        }
    };
    const service = createAssetService({
        assetRepository, categoryRepository, locationRepository
    });
    const controller = createAssetController({ assetService: service });
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
        if (organizationId) req.user = { id: "test-user", organizationId, role };
        next();
    });
    const protectedRoute = [
        requirePermission(PERMISSIONS.EDIT_ASSETS), validateParams(assetIdParamsSchema)
    ];
    app.patch("/assets/:assetId", ...protectedRoute,
        validateBody(updateAssetBodySchema), controller.updateAsset);
    app.patch("/assets/:assetId/status", ...protectedRoute,
        validateBody(updateAssetStatusBodySchema), controller.updateAssetStatus);
    app.use(errorHandler);
    return { app, calls };
}

test("metadata PATCH changes only permitted fields and preserves QR/image/status", async () => {
    const { app, calls } = makeApp();
    const response = await request(app).patch(PATCH).send({
        name: "Updated oscilloscope", description: null,
        manufacturer: "Example", categoryId: CAT, locationId: LOC
    }).expect(200);
    assert.equal(response.body.data.name, "Updated oscilloscope");
    assert.equal(response.body.data.imageMimeType, "image/png");
    assert.equal(response.body.data.qrToken, "fixed-qr");
    assert.equal(response.body.data.operationalStatus, "OPERATIONAL");
    assert.equal(calls.length, 1);
    assert.equal(calls[0].org, ORG);
});
test("strict PATCH rejects unauthorized fields, empty payload and malformed data", async () => {
    const { app, calls } = makeApp();
    for (const data of [{}, { name: "" }, { assetCode: "!invalid" },
        { operationalStatus: "RETIRED" }, { organizationId: ORG },
        { qrToken: "bad" }, { imageFileName: "bad.png" },
        { updatedAt: "2026-12-02" }, { categoryId: "bad" }]) {
        await request(app).patch(PATCH).send(data).expect(400);
    }
    assert.equal(calls.length, 0);
});
test("role, auth and organization restrictions stop writes", async () => {
    for (const role of [ROLES.STANDARD_USER, ROLES.TECHNICIAN, ROLES.SUPERVISOR]) {
        const { app, calls } = makeApp({ role });
        await request(app).patch(PATCH).send({ name: "Wrong" }).expect(403);
        await request(app).patch(STATUS)
            .send({ operationalStatus: "UNAVAILABLE" }).expect(403);
        assert.equal(calls.length, 0);
    }
    await request(makeApp({ organizationId: null }).app)
        .patch(PATCH).send({ name: "Wrong" }).expect(401);
    const foreign = makeApp({ organizationId: "other-org" });
    await request(foreign.app).patch(PATCH).send({ name: "Wrong" }).expect(404);
    await request(foreign.app).patch(STATUS)
        .send({ operationalStatus: "RETIRED" }).expect(404);
    assert.equal(foreign.calls.length, 0);
});
test("same-organization category/location checked and duplicate code is 409", async () => {
    const invalidCategory = await request(makeApp().app).patch(PATCH)
        .send({ categoryId: "66666666-6666-4666-8666-666666666666" }).expect(400);
    assert.equal(invalidCategory.body.error.code, "INVALID_CATEGORY");
    const invalidLocation = await request(makeApp().app).patch(PATCH)
        .send({ locationId: "77777777-7777-4777-8777-777777777777" }).expect(400);
    assert.equal(invalidLocation.body.error.code, "INVALID_LOCATION");
    const duplicate = await request(makeApp({ duplicate: true }).app).patch(PATCH)
        .send({ assetCode: "DUP-001" }).expect(409);
    assert.equal(duplicate.body.error.code, "ASSET_CODE_CONFLICT");
});
test("status endpoint changes enum and RETIRED cannot reactivate", async () => {
    const { app, calls } = makeApp();
    for (const value of ["UNAVAILABLE", "UNDER_MAINTENANCE", "OPERATIONAL", "RETIRED"]) {
        const response = await request(app).patch(STATUS)
            .send({ operationalStatus: value }).expect(200);
        assert.equal(response.body.data.operationalStatus, value);
    }
    assert.equal(calls.length, 4);
    const blocked = await request(app).patch(STATUS)
        .send({ operationalStatus: "OPERATIONAL" }).expect(409);
    assert.equal(blocked.body.error.code, "ASSET_RETIRED");
    await request(app).patch(STATUS)
        .send({ operationalStatus: "RETIRED" }).expect(200);
    assert.equal(calls.length, 4);
});
test("invalid status, protected fields and concurrent status mismatch rejected", async () => {
    const { app, calls } = makeApp();
    for (const body of [{}, { operationalStatus: "BROKEN" },
        { operationalStatus: "OPERATIONAL", organizationId: ORG }]) {
        await request(app).patch(STATUS).send(body).expect(400);
    }
    await request(app).patch("/assets/not-a-uuid/status")
        .send({ operationalStatus: "UNAVAILABLE" }).expect(400);
    assert.equal(calls.length, 0);
    const stale = await request(makeApp({ stale: true }).app).patch(STATUS)
        .send({ operationalStatus: "UNAVAILABLE" }).expect(409);
    assert.equal(stale.body.error.code, "ASSET_STATUS_CONFLICT");
});
