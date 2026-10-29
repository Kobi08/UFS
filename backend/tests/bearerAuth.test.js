
import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import {createBearerAuth} from "../midleware/bearerAuth.middleware.js"
import {
    generateAccessToken,
    verifyAccessToken
} from "../utils/jwt.js";



// Only used during testing
const TEST_SECRET =
    "test-only-secret-with-sufficient-length-1234567890";

function createTestApp({
    loadAuthContext = async (userId) => ({
        userId,
        organizationId: "org_001",
        role: "STANDARD_USER"
    }),
    isTokenRevoked = async () => false
} = {}) {

    const app = express();

    const middleware = createBearerAuth({
        verifyToken: (token) =>
            verifyAccessToken(token, TEST_SECRET),

        loadAuthContext,
        isTokenRevoked
    });

    app.get("/protected", middleware, (req, res) => {
        return res.status(200).json({
            data: req.user
        });
    });

    return app;
}

test("Rejects requests without a Bearer token", async () => {
    await request(createTestApp())
        .get("/protected")
        .expect(401);
});

test("Accepts a valid token with active membership", async () => {
    const token = generateAccessToken(
        "user_001",
        TEST_SECRET
    );

    const response = await request(createTestApp())
        .get("/protected")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

    assert.deepEqual(response.body.data, {
        id: "user_001",
        organizationId: "org_001",
        role: "STANDARD_USER"
    });
});

test("Rejects an invalid token", async () => {
    await request(createTestApp())
        .get("/protected")
        .set("Authorization", "Bearer invalid-token")
        .expect(401);
});

test("Rejects a revoked token", async () => {
    const token = generateAccessToken(
        "user_001",
        TEST_SECRET
    );

    const app = createTestApp({
        isTokenRevoked: async () => true
    });

    await request(app)
        .get("/protected")
        .set("Authorization", `Bearer ${token}`)
        .expect(401);
});

test("Rejects a user without active membership", async () => {
    const token = generateAccessToken(
        "user_001",
        TEST_SECRET
    );

    const app = createTestApp({
        loadAuthContext: async () => null
    });

    await request(app)
        .get("/protected")
        .set("Authorization", `Bearer ${token}`)
        .expect(401);
});
