
import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";

import {
    generateAccessToken,
    verifyAccessToken
} from "../utils/jwt.js";

import {
    createBearerAuth
} from "../midleware/bearerAuth.middleware.js";

import {
    createMeService,
    createLogoutService
} from "../service/auth.service.js";

import {
    createMeController,
    createLogoutController
} from "../controller/auth.controller.js";

import {
    errorHandler
} from "../midleware/error.middleware.js";

const TEST_SECRET =
    "test-only-secret-with-sufficient-length-1234567890";

function createTestApp() {
    const app = express();
    const revokedTokens = new Set();

    const bearerAuth = createBearerAuth({
        verifyToken: (token) =>
            verifyAccessToken(token, TEST_SECRET),

        loadAuthContext: async (userId) => ({
            userId,
            organizationId: "org_001",
            role: "STANDARD_USER"
        }),

        isTokenRevoked: async (jti) =>
            revokedTokens.has(jti)
    });

    const getCurrentUser = createMeService({
        findAuthProfile: async ({ userId }) => ({
            id: userId,
            name: "Demo Student",
            email: "student@example.com",
            activeOrganization: {
                id: "org_001",
                name: "Demo University",
                role: "STANDARD_USER"
            }
        })
    });

    const logoutCurrentToken = createLogoutService({
        revokeToken: async ({ jti }) => {
            revokedTokens.add(jti);
        }
    });

    app.get(
        "/auth/me",
        bearerAuth,
        createMeController({ getCurrentUser })
    );

    app.post(
        "/auth/logout",
        bearerAuth,
        createLogoutController({ logoutCurrentToken })
    );

    app.use(errorHandler);

    return app;
}

test("GET /auth/me returns the current user", async () => {
    const app = createTestApp();
    const token = generateAccessToken("user_001", TEST_SECRET);

    const response = await request(app)
        .get("/auth/me")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

    assert.equal(response.body.data.id, "user_001");
    assert.equal(
        response.body.data.activeOrganization.role,
        "STANDARD_USER"
    );

    assert.equal(
        response.body.data.passwordHash,
        undefined
    );
});

test("GET /auth/me rejects missing token", async () => {
    await request(createTestApp())
        .get("/auth/me")
        .expect(401);
});

test("GET /auth/me rejects invalid token", async () => {
    await request(createTestApp())
        .get("/auth/me")
        .set("Authorization", "Bearer invalid-token")
        .expect(401);
});

test("POST /auth/logout revokes the token", async () => {
    const app = createTestApp();
    const token = generateAccessToken("user_001", TEST_SECRET);

    await request(app)
        .get("/auth/me")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

    const response = await request(app)
        .post("/auth/logout")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

    assert.equal(
        response.body.data.message,
        "Logged out successfully."
    );

    // The same token must now be rejected.
    await request(app)
        .get("/auth/me")
        .set("Authorization", `Bearer ${token}`)
        .expect(401);
});

test("POST /auth/logout requires authentication", async () => {
    await request(createTestApp())
        .post("/auth/logout")
        .expect(401);
});
