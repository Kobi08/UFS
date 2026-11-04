
import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";

import { createAssetService } from "../service/asset.service.js";
import { createAssetController } from "../controller/asset.controller.js";
import { createAssetBodySchema } from "../validation/asset.validation.js";
import { validateBody } from "../midleware/validate.middleware.js";
import { requirePermission } from "../midleware/authorize.middleware.js";
import { errorHandler } from "../midleware/error.middleware.js";
import { PERMISSIONS, ROLES } from "../common/permissions.js";
import { DuplicateAssetCodeError } from "../common/asset.errors.js";

const CATEGORY_ID = "11111111-1111-4111-8111-111111111111";
const LOCATION_ID = "22222222-2222-4222-8222-222222222222";
const ASSET_ID = "33333333-3333-4333-8333-333333333333";

const validAsset = {
    assetCode: "LAB-OSC-001",
    name: "Digital Oscilloscope",
    categoryId: CATEGORY_ID,
    locationId: LOCATION_ID,
    operationalStatus: "OPERATIONAL"
};

function createTestApp({
    user = {
        id: "user_001",
        organizationId: "org_001",
        role: ROLES.ASSET_MANAGER
    },
    categoryExists = true,
    locationExists = true,
    duplicate = false
} = {}) {
    const calls = [];

    const assetRepository = {
        async create({ data }) {
            calls.push(data);

            if (duplicate) {
                throw new DuplicateAssetCodeError();
            }

            return {
                id: ASSET_ID,
                ...data
            };
        }
    };

    const categoryRepository = {
        async findByIdInOrganization({ id, organizationId }) {
            if (
                categoryExists &&
                id === CATEGORY_ID &&
                organizationId === "org_001"
            ) {
                return { id };
            }

            return null;
        }
    };

    const locationRepository = {
        async findByIdInOrganization({ id, organizationId }) {
            if (
                locationExists &&
                id === LOCATION_ID &&
                organizationId === "org_001"
            ) {
                return { id };
            }

            return null;
        }
    };

    const assetService = createAssetService({
        assetRepository,
        categoryRepository,
        locationRepository
    });

    const controller = createAssetController({
        assetService
    });

    const app = express();
    app.use(express.json());

    // Test-only simulated authenticated user.
    app.use((req, res, next) => {
        if (user) req.user = user;
        next();
    });

    app.post(
        "/api/v1/assets",
        requirePermission(PERMISSIONS.CREATE_ASSETS),
        validateBody(createAssetBodySchema),
        controller.createAsset
    );

    app.use(errorHandler);

    return { app, calls };
}

test("Asset manager can register an asset", async () => {
    const { app, calls } = createTestApp();

    const response = await request(app)
        .post("/api/v1/assets")
        .send(validAsset)
        .expect(201);

    assert.equal(response.body.data.id, ASSET_ID);
    assert.equal(response.body.data.name, validAsset.name);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].organizationId, "org_001");
});

test("Standard user cannot create assets", async () => {
    const { app, calls } = createTestApp({
        user: {
            id: "user_001",
            organizationId: "org_001",
            role: ROLES.STANDARD_USER
        }
    });

    await request(app)
        .post("/api/v1/assets")
        .send(validAsset)
        .expect(403);

    assert.equal(calls.length, 0);
});

test("Unauthenticated users cannot create assets", async () => {
    const { app, calls } = createTestApp({ user: null });

    await request(app)
        .post("/api/v1/assets")
        .send(validAsset)
        .expect(401);

    assert.equal(calls.length, 0);
});

test("Invalid or privileged fields are rejected", async () => {
    const { app, calls } = createTestApp();

    const invalidInputs = [
        { ...validAsset, name: "" },
        { ...validAsset, categoryId: "invalid-id" },
        { ...validAsset, operationalStatus: "BROKEN" },
        { ...validAsset, organizationId: "org_002" }
    ];

    for (const data of invalidInputs) {
        await request(app)
            .post("/api/v1/assets")
            .send(data)
            .expect(400);
    }

    assert.equal(calls.length, 0);
});

test("Invalid organization category is rejected", async () => {
    const { app, calls } = createTestApp({
        categoryExists: false
    });

    const response = await request(app)
        .post("/api/v1/assets")
        .send(validAsset)
        .expect(400);

    assert.equal(response.body.error.code, "INVALID_CATEGORY");
    assert.equal(calls.length, 0);
});

test("Invalid organization location is rejected", async () => {
    const { app, calls } = createTestApp({
        locationExists: false
    });

    const response = await request(app)
        .post("/api/v1/assets")
        .send(validAsset)
        .expect(400);

    assert.equal(response.body.error.code, "INVALID_LOCATION");
    assert.equal(calls.length, 0);
});

test("Duplicate asset codes return 409", async () => {
    const { app } = createTestApp({ duplicate: true });

    const response = await request(app)
        .post("/api/v1/assets")
        .send(validAsset)
        .expect(409);

    assert.equal(
        response.body.error.code,
        "ASSET_CODE_CONFLICT"
    );
});
