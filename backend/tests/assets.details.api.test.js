import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import { createAssetService } from "../service/asset.service.js";
import { createAssetController } from "../controller/asset.controller.js";
import { PERMISSIONS, ROLES } from "../common/permissions.js";
import { requirePermission } from "../midleware/authorize.middleware.js";
import { validateParams } from "../midleware/validateParams.middleware.js";
import { assetIdParamsSchema } from "../validation/asset.validation.js";
import { errorHandler } from "../midleware/error.middleware.js";

const ID = "33333333-3333-4333-8333-333333333333";
const CAT = "11111111-1111-4111-8111-111111111111";
const LOC = "22222222-2222-4222-8222-222222222222";
const record = { id: ID, name: "Digital oscilloscope", assetCode: "LAB-OSC-001" };

function makeApp({ role = ROLES.STANDARD_USER, orgId = "org_1" } = {}) {
    const calls = [];
    const assetRepository = {
        async findByIdInOrganization(args) {
            calls.push(args);
            return args.organizationId === "org_1" && args.id === ID ? record : null;
        }
    };
    const categoryRepository = {
        async findManyInOrganization({ organizationId }) {
            return organizationId === "org_1" ? [{ id: CAT, name: "Measurement equipment" }] : [];
        }
    };
    const locationRepository = {
        async findManyInOrganization({ organizationId }) {
            return organizationId === "org_1" ? [{ id: LOC, name: "Lab" }] : [];
        }
    };
    const service = createAssetService({
        assetRepository, categoryRepository, locationRepository
    });
    const controller = createAssetController({ assetService: service });
    const app = express();
    app.use((req, res, next) => {
        if (orgId) req.user = { id: "user_1", organizationId: orgId, role };
        next();
    });
    app.get("/api/v1/assets/options", requirePermission(PERMISSIONS.VIEW_ASSETS),
        controller.listAssetOptions);
    app.get("/api/v1/assets/:assetId", requirePermission(PERMISSIONS.VIEW_ASSETS),
        validateParams(assetIdParamsSchema), controller.getAssetById);
    app.use(errorHandler);
    return { app, calls };
}
test("GET asset details returns data scoped to organization", async () => {
    const { app, calls } = makeApp();
    const r = await request(app).get("/api/v1/assets/" + ID).expect(200);
    assert.equal(r.body.data.assetCode, record.assetCode);
    assert.equal(calls[0].organizationId, "org_1");
});
test("cross-organization asset details appear as 404", async () => {
    const { app } = makeApp({ orgId: "org_2" });
    const r = await request(app).get("/api/v1/assets/" + ID).expect(404);
    assert.equal(r.body.error.code, "ASSET_NOT_FOUND");
});
test("invalid UUID rejected before repository call", async () => {
    const { app, calls } = makeApp();
    await request(app).get("/api/v1/assets/bad-id").expect(400);
    assert.equal(calls.length, 0);
});
test("missing authentication and unknown roles rejected", async () => {
    await request(makeApp({ orgId: null }).app)
        .get("/api/v1/assets/" + ID).expect(401);
    await request(makeApp({ role: "UNKNOWN" }).app)
        .get("/api/v1/assets/" + ID).expect(403);
});
test("asset creation options are organization-scoped", async () => {
    const { app } = makeApp();
    const r = await request(app).get("/api/v1/assets/options").expect(200);
    assert.equal(r.body.data.categories[0].id, CAT);
    assert.equal(r.body.data.locations[0].id, LOC);
    const other = await request(makeApp({ orgId: "org_2" }).app)
        .get("/api/v1/assets/options").expect(200);
    assert.equal(other.body.data.categories.length, 0);
});
