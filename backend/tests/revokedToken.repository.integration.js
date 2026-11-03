
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { prisma } from "../database/prisma.js";

import {
    revokeToken,
    isTokenRevoked
} from "../repository/revokedToken.repository.js";

// Protect development and production databases.
if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing.");
}

const target = new URL(process.env.DATABASE_URL);

if (
    !["localhost", "127.0.0.1"].includes(target.hostname) ||
    target.pathname !== "/unicore_test" ||
    target.searchParams.get("schema") !== "public"
) {
    throw new Error(
        "This test must run against local unicore_test."
    );
}

test("RevokedToken repository persists JWT revocation", async () => {

    // Create a unique token ID for this test.
    const jti = randomUUID();

    // JWT expires in 15 minutes.
    const exp = Math.floor(Date.now() / 1000) + 900;

    try {
        // TEST 1: Token has not been revoked.
        assert.equal(await isTokenRevoked(jti), false);

        // TEST 2: Revoke the token.
        const first = await revokeToken({
            jti,
            exp
        });

        assert.equal(first.jti, jti);

        // Verify that JWT seconds were converted correctly.
        assert.equal(
            first.expiresAt.getTime(),
            exp * 1000
        );

        // TEST 3: PostgreSQL remembers the revocation.
        assert.equal(await isTokenRevoked(jti), true);

        // TEST 4: Revoking the same token again is safe.
        const second = await revokeToken({
            jti,
            exp
        });

        assert.equal(second.jti, jti);

        // TEST 5: No duplicate row was created.
        const count = await prisma.revokedToken.count({
            where: { jti }
        });

        assert.equal(count, 1);

        // TEST 6: Unknown token is not revoked.
        assert.equal(
            await isTokenRevoked(randomUUID()),
            false
        );

        // TEST 7: Invalid identifiers are rejected.
        await assert.rejects(
            () => isTokenRevoked("invalid-token-id"),
            /valid JWT UUID/
        );

    } finally {

        // Remove only the token created by this test.
        try {
            await prisma.revokedToken.deleteMany({
                where: { jti }
            });
        } finally {
            await prisma.$disconnect();
        }
    }
});
