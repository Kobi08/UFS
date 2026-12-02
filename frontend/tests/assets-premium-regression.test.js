import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fetchAssets, fetchAssetOptions, createAsset } from "../src/services/assetsApi.js";

function readSource(path) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("original UniCore asset directory design and three view modes remain wired", () => {
  const directory = readSource("../src/pages/AssetDirectory.jsx");
  const css = readSource("../src/pages/AssetDirectory.css");
  const routes = readSource("../src/app/Routes.jsx");
  const live = readSource("../src/pages/LiveAssetWorkflow.jsx");

  assert.match(routes, /path="\/assets" element={<Assets \/>}/);
  assert.match(directory, /\["grid", "table", "stack"\]/);
  assert.match(directory, /className="uc-directory-filters"/);
  assert.match(directory, /className="uc-filter-search"/);
  assert.match(directory, /uc-resource-grid/);
  assert.match(directory, /uc-resource-stack/);
  assert.match(directory, /uc-resource-table/);
  assert.match(directory, /isDemo \? "Demo data" : "Live PostgreSQL data"/);
  assert.match(directory, /fetchAssets/);
  assert.match(directory, /fetchAssetOptions/);

  for (const style of [
    ".uc-directory-filters", ".uc-resource-grid", ".uc-resource-stack",
    ".uc-stacked-card", ".uc-resource-table", ".uc-switch-view", ".uc-pager"
  ]) {
    assert.ok(css.includes(style), "Original stylesheet lost " + style);
  }

  assert.match(live, /<Field/);
  assert.match(live, /className="uc-two-panels"/);
  assert.match(live, /uc-detail-panels/);
  assert.match(live, /className="uc-detail-list"/);
  assert.match(live, /import "\.\/Workflows\.css"/);
});

test("live directory sends all four existing filter dimensions to API", async () => {
  let called;
  const controller = new AbortController();
  const request = async (path, options) => {
    called = { path, options };
    return {
      data: [],
      meta: { page: 2, limit: 12, total: 0, totalPages: 0 }
    };
  };
  const result = await fetchAssets(request, {
    page: 2, limit: 12, search: "meter", status: "OPERATIONAL",
    categoryId: "cat-id", locationId: "loc-id", signal: controller.signal
  });
  const url = new URL(called.path, "https://example.invalid");
  assert.equal(url.pathname, "/api/v1/assets");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    page: "2", limit: "12", search: "meter", status: "OPERATIONAL",
    categoryId: "cat-id", locationId: "loc-id"
  });
  assert.equal(called.options.signal, controller.signal);
  assert.equal(result.meta.page, 2);
});

test("live asset form uses real options and POST endpoint", async () => {
  const paths = [];
  const request = async (path, options) => {
    paths.push({ path, options });
    if (path.endsWith("/options")) return {
      data: { categories: [{ id: "cat-1" }], locations: [{ id: "loc-1" }] }
    };
    return { data: { id: "real-uuid" } };
  };
  const options = await fetchAssetOptions(request);
  assert.equal(options.categories.length, 1);
  const payload = {
    assetCode: "LAB-001", name: "Meter", categoryId: "cat-1",
    locationId: "loc-1", operationalStatus: "OPERATIONAL"
  };
  const saved = await createAsset(request, payload);
  assert.equal(saved.id, "real-uuid");
  assert.equal(paths[1].path, "/api/v1/assets");
  assert.equal(paths[1].options.method, "POST");
  assert.deepEqual(paths[1].options.body, payload);
});
