import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";

import { createAssetService } from "../service/asset.service.js";
import { createAssetController } from "../controller/asset.controller.js";

import { assetListQuerySchema } from "../validation/asset.validation.js";
import { validateQuery } from "../midleware/validateQuery.middleware.js";
import { requirePermission } from "../midleware/authorize.middleware.js";
import { PERMISSIONS } from "../common/permissions.js";
import { errorHandler } from "../midleware/error.middleware.js";

const sampleAsset = {
    id: "asset_789",
    assetCode: "LAB-OSC-001",
    name: "Digital Oscilloscope",
    operationalStatus: "OPERATIONAL"
};

function createTestApp({
    user = {
        id: "user_001",
        organizationId: "org_001",
        role: "STANDARD_USER"
    }
} = {}) {

    const calls = [];

    const fakeRepository = {
        async findMany(args) {
            calls.push({ method: "findMany", args });
            return [sampleAsset];
        },

        async count(args) {
            calls.push({ method: "count", args });
            return 12;
        }
    };

    const assetService = createAssetService({
        assetRepository: fakeRepository
    });

    const assetController = createAssetController({
        assetService
    });

    const app = express();

    // Test-only authenticated user simulation.
    app.use((req, res, next) => {
        if (user) {
            req.user = user;
        }
        next();
    });

    app.get(
        "/api/v1/assets",
        requirePermission(PERMISSIONS.VIEW_ASSETS),
        validateQuery(assetListQuerySchema),
        assetController.listAssets
    );

    app.use(errorHandler);

    return { app, calls };
}

test("Lists assets with validated filters and pagination", async () => {
    const { app, calls } = createTestApp();

    const response = await request(app)
        .get(
            "/api/v1/assets?page=2&limit=5&search=oscilloscope&status=OPERATIONAL"
        )
        .expect(200);

    assert.equal(response.body.data[0].name, "Digital Oscilloscope");
    assert.equal(response.body.meta.page, 2);
    assert.equal(response.body.meta.limit, 5);
    assert.equal(response.body.meta.totalPages, 3);

    const listQuery = calls.find(
        (call) => call.method === "findMany"
    ).args;

    assert.equal(listQuery.skip, 5);
    assert.equal(listQuery.take, 5);
    assert.equal(listQuery.filters.organizationId, "org_001");
    assert.equal(listQuery.filters.search, "oscilloscope");
});

test("Uses default pagination values", async () => {
    const { app } = createTestApp();

    const response = await request(app)
        .get("/api/v1/assets")
        .expect(200);

    assert.equal(response.body.meta.page, 1);
    assert.equal(response.body.meta.limit, 10);
});

test("Rejects invalid query parameters", async () => {
    const { app, calls } = createTestApp();

    const invalidQueries = [
        "?page=0",
        "?limit=500",
        "?status=BROKEN",
        "?organizationId=org_002"
    ];

    for (const query of invalidQueries) {
        const response = await request(app)
            .get(`/api/v1/assets${query}`)
            .expect(400);

        assert.equal(
            response.body.error.code,
            "VALIDATION_ERROR"
        );
    }

    assert.equal(calls.length, 0);
});

test("Rejects unauthenticated requests", async () => {
    const { app } = createTestApp({ user: null });

    await request(app)
        .get("/api/v1/assets")
        .expect(401);
});

test("Rejects users without the required permission", async () => {
    const { app } = createTestApp({
        user: {
            id: "user_001",
            organizationId: "org_001",
            role: "UNKNOWN_ROLE"
        }
    });

    await request(app)
        .get("/api/v1/assets")
        .expect(403);
});
