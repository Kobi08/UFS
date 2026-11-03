
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { prisma } from "../database/prisma.js";

import {
    revokeToken,
    isTokenRevoked
} from "../repository/revokedToken.repository.js";

// SAFETY: Never run this test against development
// or production databases.
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing.");
}

const target = new URL(databaseUrl);

if (
    !["localhost", "127.0.0.1"].includes(target.hostname) ||
    target.pathname !== "/unicore_test" ||
    target.searchParams.get("schema") !== "public"
) {
    throw new Error(
        "This test must run against local unicore_test."
    );
}

test("RevokedToken repository works with PostgreSQL", async () => {

    let organizationId;
    let userId;

    try {
        // STEP 1: Create a temporary organization.
        const organization = await prisma.organization.create({
            data: {
                name: "Revocation Test Organization",
                type: "UNIVERSITY",
                status: "ACTIVE"
            }
        });

        organizationId = organization.id;

        // STEP 2: Create a temporary user.
        const user = await prisma.user.create({
            data: {
                name: "Revocation Test User",
                email: `revocation-${randomUUID()}@example.invalid`,
                passwordHash: "synthetic-test-only",
                organizationId,
                role: "STANDARD_USER",
                status: "ACTIVE"
            }
        });

        userId = user.id;

        // Generate a unique JWT identifier.
        const jti = randomUUID();

        // Token expires 15 minutes from now.
        // JWT expiration is measured in seconds.
        const exp = Math.floor(Date.now() / 1000) + 900;

        // STEP 3: Token should initially be valid.
        const before = await isTokenRevoked(jti);

        assert.equal(before, false);

        // STEP 4: Revoke the token.
        const first = await revokeToken({
            jti,
            userId,
            exp
        });

        assert.equal(first.jti, jti);
        assert.equal(first.userId, userId);
        assert.equal(
            first.expiresAt.getTime(),
            exp * 1000
        );

        // STEP 5: Confirm PostgreSQL remembers it.
        const after = await isTokenRevoked(jti);

        assert.equal(after, true);

        // STEP 6: Revoke the same token again.
        const second = await revokeToken({
            jti,
            userId,
            exp
        });

        assert.equal(second.jti, jti);

        // STEP 7: Confirm there is only one record.
        const count = await prisma.revokedToken.count({
            where: { jti }
        });

        assert.equal(count, 1);

        // STEP 8: Another token should not be revoked.
        const unknown = await isTokenRevoked(randomUUID());

        assert.equal(unknown, false);

    } finally {

        // Always remove temporary test records.
        if (userId) {
            await prisma.revokedToken.deleteMany({
                where: { userId }
            });

            await prisma.user.delete({
                where: { id: userId }
            });
        }

        if (organizationId) {
            await prisma.organization.delete({
                where: { id: organizationId }
            });
        }

        await prisma.$disconnect();
    }
});
