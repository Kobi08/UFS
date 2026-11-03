
import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";

import {
    generateAccessToken,
    verifyAccessToken
} from "../utils/jwt.js";

import {
    createLoginService,
    createMeService,
    createLogoutService
} from "../service/auth.service.js";

import {
    createLoginController,
    createMeController,
    createLogoutController
} from "../controller/auth.controller.js";

import {
    createBearerAuth
} from "../midleware/bearerAuth.middleware.js";

import {
    errorHandler
} from "../midleware/error.middleware.js";

// Synthetic values, not actual database credentials.
const TEST_SECRET = "test-only-secret-at-least-32-bytes-long";

const PRIVATE_DETAIL =
    "SENSITIVE_INTERNAL_DATABASE_CONNECTION_DETAILS";

// Simulate a failed PostgreSQL query.
async function databaseFailure() {
    throw new Error(PRIVATE_DETAIL);
}

// Check that the API doesn't expose database details.
function assertSafeFailure(response) {
    assert.equal(response.status, 500);

    assert.equal(
        JSON.stringify(response.body).includes(PRIVATE_DETAIL),
        false
    );
}

// Create a test application with injectable dependencies.
function createProtectedTestApp({
    isTokenRevoked = async () => false,
    loadAuthContext = async (userId) => ({
        userId,
        organizationId: "test-organization",
        role: "STANDARD_USER"
    }),
    findAuthProfile = async () => ({
        id: "test-user",
        name: "Synthetic User",
        email: "synthetic@example.invalid",
        activeOrganization: {
            id: "test-organization",
            name: "Synthetic Organization",
            role: "STANDARD_USER"
        }
    }),
    revokeToken = async () => {}
} = {}) {

    const app = express();

    const bearerAuth = createBearerAuth({
        verifyToken: (token) =>
            verifyAccessToken(token, TEST_SECRET),

        loadAuthContext,
        isTokenRevoked
    });

    const getCurrentUser = createMeService({
        findAuthProfile
    });

    const logoutCurrentToken = createLogoutService({
        revokeToken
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

// A valid synthetic JWT for the protected routes.
function makeToken() {
    return generateAccessToken(
        "test-user",
        TEST_SECRET
    );
}

// TEST 1: Login database failure.
test("Login hides database errors", async () => {

    const loginUser = createLoginService({
        userRepository: {
            findUserByEmail: databaseFailure
        },
        loadAuthContext: async () => null,
        issueAccessToken: async () => "unused"
    });

    const app = express();
    app.use(express.json());

    app.post(
        "/auth/login",
        createLoginController({ loginUser })
    );

    app.use(errorHandler);

    const response = await request(app)
        .post("/auth/login")
        .send({
            email: "synthetic@example.invalid",
            password: "test-password"
        });

    assertSafeFailure(response);
});

// TEST 2: Revocation lookup database failure.
test("Bearer authentication fails safely when database lookup fails", async () => {

    const app = createProtectedTestApp({
        isTokenRevoked: databaseFailure
    });

    const response = await request(app)
        .get("/auth/me")
        .set("Authorization", `Bearer ${makeToken()}`);

    assertSafeFailure(response);
});

// TEST 3: Profile lookup database failure.
test("Profile request hides database errors", async () => {

    const app = createProtectedTestApp({
        findAuthProfile: databaseFailure
    });

    const response = await request(app)
        .get("/auth/me")
        .set("Authorization", `Bearer ${makeToken()}`);

    assertSafeFailure(response);
});

// TEST 4: Logout persistence database failure.
test("Logout does not report success when database writes fail", async () => {

    const app = createProtectedTestApp({
        revokeToken: databaseFailure
    });

    const response = await request(app)
        .post("/auth/logout")
        .set("Authorization", `Bearer ${makeToken()}`);

    assertSafeFailure(response);
});
