
import test from "node:test";
import express from "express";
import request from "supertest";


import { requirePermission } from "../midleware/authorize.middleware.js";
import { errorHandler } from "../midleware/error.middleware.js";
import { PERMISSIONS, ROLES } from "../common/permissions.js";

function createTestApp(role = null) {
    const app = express();

    app.use(express.json());

    // Test-only simulation of authenticated user context.
    app.use((req, res, next) => {
        if (role) {
            req.user = {
                id: "user_001",
                organizationId: "org_001",
                role
            };
        }

        next();
    });

    app.get(
        "/view",
        requirePermission(PERMISSIONS.VIEW_ASSETS),
        (req, res) => {
            res.status(200).json({ data: "View allowed" });
        }
    );

    app.post(
        "/create",
        requirePermission(PERMISSIONS.CREATE_ASSETS),
        (req, res) => {
            res.status(200).json({ data: "Create allowed" });
        }
    );

    app.use(errorHandler);

    return app;
}

test("Standard user can view assets", async () => {
    await request(createTestApp(ROLES.STANDARD_USER))
        .get("/view")
        .expect(200);
});

test("Asset manager can create assets", async () => {
    await request(createTestApp(ROLES.ASSET_MANAGER))
        .post("/create")
        .expect(200);
});

test("Standard user cannot create assets", async () => {
    await request(createTestApp(ROLES.STANDARD_USER))
        .post("/create")
        .expect(403);
});

test("Unauthenticated requests are rejected", async () => {
    await request(createTestApp())
        .get("/view")
        .expect(401);
});

test("Unknown roles are denied", async () => {
    await request(createTestApp("UNKNOWN_ROLE"))
        .post("/create")
        .expect(403);
});

test("Client cannot grant itself administrator permission", async () => {
    await request(createTestApp(ROLES.STANDARD_USER))
        .post("/create")
        .set("x-role", "ADMINISTRATOR")
        .send({ role: "ADMINISTRATOR" })
        .expect(403);
});
