
import test from "node:test";
import assert from "node:assert/strict";

import { createAssetService } from "../service/asset.service.js";
import { ApiError } from "../utils/apiError.js";

const sampleAsset = {
    id: "asset_789",
    assetCode: "LAB-OSC-001",
    name: "Digital Oscilloscope",
    categoryId: "cat_01",
    categoryName: "Laboratory Equipment",
    locationId: "loc_01",
    locationName: "Electronics Lab",
    operationalStatus: "OPERATIONAL"
};

test("Returns assets with pagination metadata", async () => {

    const fakeRepository = {
        findMany: async () => [sampleAsset],
        count: async () => 24
    };

    const service = createAssetService({
        assetRepository: fakeRepository
    });

    const result = await service.listAssets({
        auth: { organizationId: "org_001" },
        query: { page: 1, limit: 10 }
    });

    assert.equal(result.data.length, 1);
    assert.equal(result.data[0].name, "Digital Oscilloscope");
    assert.equal(result.meta.page, 1);
    assert.equal(result.meta.limit, 10);
    assert.equal(result.meta.total, 24);
    assert.equal(result.meta.totalPages, 3);
});

test("Calculates pagination offset correctly", async () => {

    /** @type {{ filters?: object, skip: number, take: number } | null} */
    let receivedQuery = null;

    const fakeRepository = {
        findMany: async (query) => {
            receivedQuery = query;
            return [];
        },
        count: async () => 25
    };

    const service = createAssetService({
        assetRepository: fakeRepository
    });

    await service.listAssets({
        auth: { organizationId: "org_001" },
        query: { page: 2, limit: 10 }
    });

    assert.ok(receivedQuery, "findMany should have been called");
    assert.equal(receivedQuery.skip, 10);
    assert.equal(receivedQuery.take, 10);
});

test("Applies organization and asset filters", async () => {

    let listFilters;
    let countFilters;

    const fakeRepository = {
        findMany: async ({ filters }) => {
            listFilters = filters;
            return [sampleAsset];
        },
        count: async ({ filters }) => {
            countFilters = filters;
            return 1;
        }
    };

    const service = createAssetService({
        assetRepository: fakeRepository
    });

    await service.listAssets({
        auth: { organizationId: "org_001" },
        query: {
            search: " oscilloscope ",
            status: "OPERATIONAL",
            categoryId: "cat_01"
        }
    });

    const expectedFilters = {
        organizationId: "org_001",
        search: "oscilloscope",
        operationalStatus: "OPERATIONAL",
        categoryId: "cat_01"
    };

    assert.deepEqual(listFilters, expectedFilters);
    assert.deepEqual(countFilters, expectedFilters);
});

test("Rejects requests without organization context", async () => {

    const fakeRepository = {
        findMany: async () => [],
        count: async () => 0
    };

    const service = createAssetService({
        assetRepository: fakeRepository
    });

    await assert.rejects(
        () => service.listAssets({
            auth: {},
            query: {}
        }),
        (error) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.statusCode, 401);
        return true;
    });
});
