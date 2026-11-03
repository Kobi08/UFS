
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import argon2 from "argon2";
import express from "express";
import request from "supertest";

import { prisma } from "../database/prisma.js";

import {
    findUserByEmail,
    loadAuthContext
} from "../repository/user.repository.js";

import {
    createLoginService
} from "../service/auth.service.js";

import {
    createLoginController
} from "../controller/auth.controller.js";

import {
    errorHandler
} from "../midleware/error.middleware.js";

// Safety: never run this test against development
// or production databases.
if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing.");
}

const target = new URL(process.env.DATABASE_URL);

if (
    !["localhost", "127.0.0.1"].includes(target.hostname) ||
    target.pathname !== "/unicore_test" ||
    target.searchParams.get("schema") !== "public"
) {
    throw new Error("Use local unicore_test only.");
}

// Use the real login service and PostgreSQL repositories.
const loginUser = createLoginService({
    userRepository: { findUserByEmail },
    loadAuthContext,
    issueAccessToken: async () => "synthetic-test-token"
});

const app = express();
app.use(express.json());

app.post(
    "/api/v1/auth/login",
    createLoginController({ loginUser })
);

app.use(errorHandler);

test("Database-backed login security checks", async () => {
    const organizationIds = [];
    const userIds = [];

    const password = `Test-${randomUUID()}`;
    const passwordHash = await argon2.hash(password);

    try {
        // Create one active and one inactive organization.
        const activeOrg = await prisma.organization.create({
            data: {
                name: "Login Test Active Org",
                type: "UNIVERSITY",
                status: "ACTIVE"
            }
        });
        organizationIds.push(activeOrg.id);

        const inactiveOrg = await prisma.organization.create({
            data: {
                name: "Login Test Inactive Org",
                type: "UNIVERSITY",
                status: "INACTIVE"
            }
        });
        organizationIds.push(inactiveOrg.id);

        // Helper for creating synthetic test users.
        async function createUser(status, organizationId) {
            const user = await prisma.user.create({
                data: {
                    name: "Synthetic Test User",
                    email: `login-${randomUUID()}@example.invalid`,
                    passwordHash,
                    status,
                    organizationId,
                    role: "STANDARD_USER"
                }
            });

            userIds.push(user.id);
            return user;
        }

        const activeUser = await createUser(
            "ACTIVE",
            activeOrg.id
        );

        const inactiveUser = await createUser(
            "INACTIVE",
            activeOrg.id
        );

        const inactiveOrgUser = await createUser(
            "ACTIVE",
            inactiveOrg.id
        );

        // TEST 1: Active user and active organization.
        const success = await request(app)
            .post("/api/v1/auth/login")
            .send({
                email: activeUser.email,
                password
            })
            .expect(200);

        assert.equal(success.body.data.user.id, activeUser.id);
        assert.equal(
            success.body.data.user.passwordHash,
            undefined
        );

        // TEST 2: Incorrect password.
        await request(app)
            .post("/api/v1/auth/login")
            .send({
                email: activeUser.email,
                password: "incorrect-password"
            })
            .expect(401);

        // TEST 3: Inactive user.
        await request(app)
            .post("/api/v1/auth/login")
            .send({
                email: inactiveUser.email,
                password
            })
            .expect(401);

        // TEST 4: Inactive organization.
        await request(app)
            .post("/api/v1/auth/login")
            .send({
                email: inactiveOrgUser.email,
                password
            })
            .expect(401);

        // TEST 5: Unknown user.
        await request(app)
            .post("/api/v1/auth/login")
            .send({
                email: "unknown@example.invalid",
                password
            })
            .expect(401);

    } finally {
        try {
            await prisma.user.deleteMany({
                where: { id: { in: userIds } }
            });

            await prisma.organization.deleteMany({
                where: { id: { in: organizationIds } }
            });
        } finally {
            await prisma.$disconnect();
        }
    }
});
