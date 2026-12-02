import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import argon2 from "argon2";
import request from "supertest";
import { app } from "../app.js";
import { prisma } from "../database/prisma.js";
import { removeAssetImage } from "../utils/assetImageStorage.js";

// This integration file is intentionally excluded from default npm test.
// Run only against the disposable local/CI unicore_test database.
const url = new URL(process.env.DATABASE_URL || "postgresql://none@none/invalid");
if (!["localhost", "127.0.0.1"].includes(url.hostname) ||
    url.pathname !== "/unicore_test" ||
    url.searchParams.get("schema") !== "public") {
    throw new Error("Asset DB integration tests require local unicore_test (schema=public).");
}

test("PostgreSQL-backed asset workflow and tenant isolation", async () => {
    const suffix = randomUUID();
    const password = "Integration-Strong-" + suffix;
    const passwordHash = await argon2.hash(password);
    const created = { assets: [], categories: [], locations: [], users: [], orgs: [] };
    try {
        const orgA = await prisma.organization.create({
            data: { name: "Asset test A " + suffix, type: "UNIVERSITY" }
        });
        const orgB = await prisma.organization.create({
            data: { name: "Asset test B " + suffix, type: "UNIVERSITY" }
        });
        created.orgs.push(orgA.id, orgB.id);
        async function user(orgId, role, label) {
            const record = await prisma.user.create({
                data: {
                    organizationId: orgId, role, status: "ACTIVE",
                    name: label,
                    email: "asset-" + label + "-" + suffix + "@example.invalid",
                    passwordHash
                }
            });
            created.users.push(record.id);
            return record;
        }
        const manager = await user(orgA.id, "ASSET_MANAGER", "manager");
        const standard = await user(orgA.id, "STANDARD_USER", "standard");
        const outsider = await user(orgB.id, "ASSET_MANAGER", "outsider");
        async function token(u) {
            const r = await request(app)
                .post("/api/v1/auth/login")
                .send({ email: u.email, password }).expect(200);
            return r.body.data.accessToken;
        }
        const managerToken = await token(manager);
        const standardToken = await token(standard);
        const outsiderToken = await token(outsider);
        const catA = await prisma.assetCategory.create({
            data: { organizationId: orgA.id, name: "Measurement" }
        });
        const catB = await prisma.assetCategory.create({
            data: { organizationId: orgB.id, name: "Other" }
        });
        created.categories.push(catA.id, catB.id);
        const locA = await prisma.location.create({
            data: { organizationId: orgA.id, name: "Lab A" }
        });
        const locB = await prisma.location.create({
            data: { organizationId: orgB.id, name: "Lab B" }
        });
        created.locations.push(locA.id, locB.id);

        const bearer = t => ({ Authorization: "Bearer " + t });
        const options = await request(app).get("/api/v1/assets/options")
            .set(bearer(managerToken)).expect(200);
        assert.equal(options.body.data.categories.length, 1);
        assert.equal(options.body.data.locations.length, 1);

        const payload = {
            assetCode: "SCOPE-" + suffix.slice(0, 8),
            name: "Scope test equipment", categoryId: catA.id,
            locationId: locA.id, operationalStatus: "OPERATIONAL"
        };
        const post = await request(app).post("/api/v1/assets")
            .set(bearer(managerToken)).send(payload).expect(201);
        const id = post.body.data.id;
        assert.ok(id);
        created.assets.push(id);

        // Anonymous scan uses the real Prisma QR token, not the asset ID or JWT.
        const qrToken = post.body.data.qrToken;
        const publicPath = "/api/v1/public/assets/" + qrToken;
        assert.ok(qrToken);
        const anonymous = await request(app).get(publicPath).expect(200);
        assert.deepEqual(anonymous.body, {
            data: {
                name: payload.name,
                assetCode: payload.assetCode,
                operationalStatus: "OPERATIONAL"
            }
        });
        assert.equal(anonymous.headers["cache-control"], "no-store");
        await request(app).get("/api/v1/public/assets/invalid-qr").expect(400);
        await request(app).get(
            "/api/v1/public/assets/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
        ).expect(404);

        // Real, private image upload through the same authenticated asset route.
        const photoPath = "/api/v1/assets/" + id + "/image";
        const png = Buffer.from(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9o6P1kEAAAAASUVORK5CYII=",
            "base64"
        );
        const missingPhoto = await request(app).get(photoPath)
            .set(bearer(managerToken)).expect(404);
        assert.equal(missingPhoto.body.error.code, "ASSET_IMAGE_NOT_FOUND");

        await request(app).put(photoPath)
            .set(bearer(standardToken))
            .set("Content-Type", "image/png")
            .send(png).expect(403);
        await request(app).get(photoPath)
            .set(bearer(outsiderToken)).expect(404);
        await request(app).put(photoPath)
            .set(bearer(outsiderToken))
            .set("Content-Type", "image/png")
            .send(png).expect(404);

        const invalidImage = await request(app).put(photoPath)
            .set(bearer(managerToken))
            .set("Content-Type", "image/png")
            .send(Buffer.from("Not a real PNG")).expect(400);
        assert.equal(invalidImage.body.error.code, "INVALID_IMAGE_DATA");
        const wrongType = await request(app).put(photoPath)
            .set(bearer(managerToken))
            .set("Content-Type", "image/svg+xml")
            .send(Buffer.from("<svg></svg>")).expect(415);
        assert.equal(wrongType.body.error.code, "INVALID_IMAGE_TYPE");

        const uploaded = await request(app).put(photoPath)
            .set(bearer(managerToken))
            .set("Content-Type", "image/png")
            .send(png).expect(200);
        assert.equal(uploaded.body.data.imageMimeType, "image/png");
        assert.ok(uploaded.body.data.imageUpdatedAt);

        const photoGet = await request(app).get(photoPath)
            .set(bearer(standardToken)).expect(200);
        assert.match(photoGet.headers["content-type"], /image\/png/);
        assert.equal(photoGet.headers["cache-control"], "private, no-store");
        assert.equal(photoGet.headers["x-content-type-options"], "nosniff");
        assert.deepEqual(photoGet.body, png);
        const repeat = await request(app).put(photoPath)
            .set(bearer(managerToken))
            .set("Content-Type", "image/png")
            .send(png).expect(200);
        assert.ok(repeat.body.data.imageUpdatedAt);

        const details = await request(app).get("/api/v1/assets/" + id)
            .set(bearer(managerToken)).expect(200);
        assert.equal(details.body.data.category.name, "Measurement");

        const listing = await request(app).get("/api/v1/assets?search=" + payload.assetCode)
            .set(bearer(managerToken)).expect(200);
        assert.equal(listing.body.data.length, 1);
        assert.equal(listing.body.meta.total, 1);

        // PATCH metadata is scoped, preserves photo/QR/status and accepts nullable text.
        const originalToken = details.body.data.qrToken;
        const editPath = "/api/v1/assets/" + id;
        const statusPath = editPath + "/status";
        const edited = await request(app).patch(editPath)
            .set(bearer(managerToken))
            .send({
                name: "Updated oscilloscope", description: "Calibrated",
                manufacturer: "Example Instrument", categoryId: catA.id,
                locationId: locA.id
            }).expect(200);
        assert.equal(edited.body.data.name, "Updated oscilloscope");
        assert.equal(edited.body.data.imageMimeType, "image/png");
        assert.equal(edited.body.data.qrToken, originalToken);
        assert.equal(edited.body.data.operationalStatus, "OPERATIONAL");
        const refreshed = await request(app).get(editPath)
            .set(bearer(managerToken)).expect(200);
        assert.equal(refreshed.body.data.name, "Updated oscilloscope");
        const foundByName = await request(app).get("/api/v1/assets?search=Updated%20oscilloscope")
            .set(bearer(managerToken)).expect(200);
        assert.ok(foundByName.body.data.some(item => item.id === id));

        await request(app).patch(editPath).set(bearer(standardToken))
            .send({ name: "Forbidden" }).expect(403);
        await request(app).patch(editPath).set(bearer(outsiderToken))
            .send({ name: "Foreign" }).expect(404);
        await request(app).patch(statusPath).set(bearer(outsiderToken))
            .send({ operationalStatus: "RETIRED" }).expect(404);
        await request(app).patch(statusPath).set(bearer(standardToken))
            .send({ operationalStatus: "UNAVAILABLE" }).expect(403);
        const badEdit = await request(app).patch(editPath).set(bearer(managerToken))
            .send({ operationalStatus: "RETIRED" }).expect(400);
        assert.equal(badEdit.body.error.code, "VALIDATION_ERROR");
        const badCategory = await request(app).patch(editPath).set(bearer(managerToken))
            .send({ categoryId: catB.id }).expect(400);
        assert.equal(badCategory.body.error.code, "INVALID_CATEGORY");
        const badLocation = await request(app).patch(editPath).set(bearer(managerToken))
            .send({ locationId: locB.id }).expect(400);
        assert.equal(badLocation.body.error.code, "INVALID_LOCATION");

        // The existing composite index must protect code uniqueness on PATCH too.
        const secondCode = "SECOND-" + suffix.slice(0, 8);
        const second = await request(app).post("/api/v1/assets")
            .set(bearer(managerToken))
            .send({ ...payload, assetCode: secondCode }).expect(201);
        created.assets.push(second.body.data.id);
        const codeConflict = await request(app).patch(editPath)
            .set(bearer(managerToken))
            .send({ assetCode: secondCode }).expect(409);
        assert.equal(codeConflict.body.error.code, "ASSET_CODE_CONFLICT");

        // Status changes are independent from metadata; retirement is terminal.
        for (const status of [
            "UNAVAILABLE", "UNDER_MAINTENANCE", "OPERATIONAL", "RETIRED"
        ]) {
            const response = await request(app).patch(statusPath)
                .set(bearer(managerToken))
                .send({ operationalStatus: status }).expect(200);
            assert.equal(response.body.data.operationalStatus, status);
            assert.equal(response.body.data.qrToken, originalToken);
            assert.equal(response.body.data.imageMimeType, "image/png");
            // The same QR label always reflects current persisted status.
            const scan = await request(app).get(publicPath).expect(200);
            assert.equal(scan.body.data.operationalStatus, status);
            assert.deepEqual(Object.keys(scan.body.data).sort(),
                ["assetCode", "name", "operationalStatus"]);
        }
        const reactivated = await request(app).patch(statusPath)
            .set(bearer(managerToken))
            .send({ operationalStatus: "OPERATIONAL" }).expect(409);
        assert.equal(reactivated.body.error.code, "ASSET_RETIRED");
        const finalRecord = await request(app).get(editPath)
            .set(bearer(managerToken)).expect(200);
        assert.equal(finalRecord.body.data.operationalStatus, "RETIRED");

        const dup = await request(app).post("/api/v1/assets")
            .set(bearer(managerToken)).send(payload).expect(409);
        assert.equal(dup.body.error.code, "ASSET_CODE_CONFLICT");

        const foreignCategory = await request(app).post("/api/v1/assets")
            .set(bearer(managerToken))
            .send({ ...payload, assetCode: "OTHER-ONE", categoryId: catB.id })
            .expect(400);
        assert.equal(foreignCategory.body.error.code, "INVALID_CATEGORY");

        const forbidden = await request(app).post("/api/v1/assets")
            .set(bearer(standardToken))
            .send({ ...payload, assetCode: "OTHER-TWO" }).expect(403);
        assert.equal(forbidden.body.error.code, "FORBIDDEN");

        await request(app).get("/api/v1/assets/" + id)
            .set(bearer(outsiderToken)).expect(404);
        const otherListing = await request(app).get("/api/v1/assets")
            .set(bearer(outsiderToken)).expect(200);
        assert.equal(otherListing.body.data.length, 0);

        const blockedOrgQuery = await request(app)
            .get("/api/v1/assets?organizationId=" + orgB.id)
            .set(bearer(managerToken)).expect(400);
        assert.equal(blockedOrgQuery.body.error.code, "VALIDATION_ERROR");
    } finally {
        const stored = await prisma.asset.findMany({
            where: { id: { in: created.assets } },
            select: { imageFileName: true }
        });
        for (const image of stored) {
            if (image.imageFileName) await removeAssetImage(image.imageFileName);
        }
        await prisma.asset.deleteMany({ where: { id: { in: created.assets } } });
        await prisma.assetCategory.deleteMany({ where: { id: { in: created.categories } } });
        await prisma.location.deleteMany({ where: { id: { in: created.locations } } });
        await prisma.user.deleteMany({ where: { id: { in: created.users } } });
        await prisma.organization.deleteMany({ where: { id: { in: created.orgs } } });
        await prisma.$disconnect();
    }
});
