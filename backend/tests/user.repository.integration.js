import test from "node:test";
// import supertest from "supertest";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { prisma } from "../database/prisma.js";
import { findUserByEmail } from "../repository/user.repository.js";

// Test ONLY against our dedicated local test database.
test("User repository reads real PostgreSQL records", async () => {
    const databaseUrl = new URL(process.env.DATABASE_URL);

    if (
        databaseUrl.hostname !== "localhost" ||
        databaseUrl.pathname !== "/unicore_test"
    ) {
        throw new Error(
            "Refusing to run outside local unicore_test database"
        );
    }

    let organizationId;
    let userId;

    try {
        // Create a temporary organization.
        const organization = await prisma.organization.create({
            data: {
                name: "Integration Test Organization",
                type: "TEST"
            }
        });

        organizationId = organization.id;

        // Generate a unique email for this test.
        const email = `test-${randomUUID()}@example.invalid`;

        // This test only reads the hash; it doesn't authenticate.
        const user = await prisma.user.create({
            data: {
                name: "Integration Test User",
                email,
                passwordHash: "synthetic-test-only",
                organizationId,
                role: "STANDARD_USER"
            }
        });

        userId = user.id;

        // Verify an existing user can be retrieved.
        const found = await findUserByEmail(email);

        assert.ok(found);
        assert.equal(found.id, user.id);
        assert.equal(found.email, email);

        // Verify an unknown user returns null.
        const missing = await findUserByEmail(
            `missing-${randomUUID()}@example.invalid`
        );

        assert.equal(missing, null);

    } finally {
        // Remove only records created by this test.
        try {
            if (userId) {
                await prisma.user.delete({
                    where: { id: userId }
                });
            }

            if (organizationId) {
                await prisma.organization.delete({
                    where: { id: organizationId }
                });
            }
        } finally {
            await prisma.$disconnect();
        }
    }
});
