
import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import * as argon2 from "argon2";

import { createLoginService } from "../service/auth.service.js";
import { createLoginController } from "../controller/auth.controller.js";

import {
    generateAccessToken,
    verifyAccessToken
} from "../utils/jwt.js";

import { loginSchema } from "../validation/auth.validation.js";
import { validateBody } from "../midleware/validate.middleware.js";
import { errorHandler } from "../midleware/error.middleware.js";


const TEST_SECRET = "test-only-secret-with-sufficient-length-1234567890";

const passwordHash = await argon2.hash("correct-password");

function createTestApp(options = {}) {
    const app = express();
    app.use(express.json());

    const userRepository = {
        findUserByEmail: async (email) => {
            if (email !== "student@example.com") {
                return null;
            }

            return {
                id: "user_001",
                name: "Demo Student",
                email,
                passwordHash
            };
        }
    };

    const loginUser = createLoginService({
        userRepository,

        loadAuthContext: options.loadAuthContext ??
            (async (userId) => ({
                userId,
                organizationId: "org_001",
                role: "STANDARD_USER"
            })),

        issueAccessToken: (userId) =>
            generateAccessToken(userId, TEST_SECRET)
    });

    app.post(
        "/login",
        validateBody(loginSchema),
        createLoginController({ loginUser })
    );

    app.use(errorHandler);

    return app;
}

test("Valid credentials return a Bearer token", async () => {
    const response = await request(createTestApp())
        .post("/login")
        .send({
            email: "student@example.com",
            password: "correct-password"
        })
        .expect(200);

    assert.equal(response.body.data.tokenType, "Bearer");
    assert.equal(response.body.data.expiresIn, 900);
    assert.equal(response.body.data.user.id, "user_001");

    // Password hashes must never appear in public responses.
    assert.equal(
        response.body.data.user.passwordHash,
        undefined
    );

    const payload = verifyAccessToken(
        response.body.data.accessToken,
        TEST_SECRET
    );

    assert.equal(payload.sub, "user_001");
});

test("Wrong password returns 401", async () => {
    const response = await request(createTestApp())
        .post("/login")
        .send({
            email: "student@example.com",
            password: "wrong-password"
        })
        .expect(401);

    assert.equal(
        response.body.error.code,
        "INVALID_CREDENTIALS"
    );
});

test("Unknown user returns 401", async () => {
    await request(createTestApp())
        .post("/login")
        .send({
            email: "unknown@example.com",
            password: "correct-password"
        })
        .expect(401);
});

test("Inactive membership prevents login", async () => {
    const app = createTestApp({
        loadAuthContext: async () => null
    });

    await request(app)
        .post("/login")
        .send({
            email: "student@example.com",
            password: "correct-password"
        })
        .expect(401);
});
