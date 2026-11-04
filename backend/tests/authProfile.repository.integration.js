
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { prisma } from "../database/prisma.js";
import { findAuthProfile } from "../repository/user.repository.js";

// Prevent accidental execution against development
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
        "This test must use local unicore_test."
    );
}

test("findAuthProfile enforces organization and status checks", async () => {

    const organizationIds = [];
    const userIds = [];

    try {
        // STEP 1: Create an ACTIVE organization.
        const activeOrg = await prisma.organization.create({
            data: {
                name: "Auth Profile Test Organization",
                type: "UNIVERSITY",
                status: "ACTIVE"
            }
        });

        organizationIds.push(activeOrg.id);

        // STEP 2: Create another ACTIVE organization.
        const otherOrg = await prisma.organization.create({
            data: {
                name: "Other Test Organization",
                type: "UNIVERSITY",
                status: "ACTIVE"
            }
        });

        organizationIds.push(otherOrg.id);

        // STEP 3: Create an INACTIVE organization.
        const inactiveOrg = await prisma.organization.create({
            data: {
                name: "Inactive Test Organization",
                type: "UNIVERSITY",
                status: "INACTIVE"
            }
        });

        organizationIds.push(inactiveOrg.id);

        // STEP 4: Create an ACTIVE user.
        const activeUser = await prisma.user.create({
            data: {
                name: "Active Test User",
                email: `active-${randomUUID()}@example.invalid`,
                passwordHash: "synthetic-test-hash",
                organizationId: activeOrg.id,
                role: "STANDARD_USER",
                status: "ACTIVE"
            }
        });

        userIds.push(activeUser.id);

        // STEP 5: Create an INACTIVE user.
        const inactiveUser = await prisma.user.create({
            data: {
                name: "Inactive Test User",
                email: `inactive-${randomUUID()}@example.invalid`,
                passwordHash: "synthetic-test-hash",
                organizationId: activeOrg.id,
                role: "STANDARD_USER",
                status: "INACTIVE"
            }
        });

        userIds.push(inactiveUser.id);

        // STEP 6: Create an ACTIVE user in an
        // INACTIVE organization.
        const userInInactiveOrg = await prisma.user.create({
            data: {
                name: "Inactive Organization User",
                email: `inactive-org-${randomUUID()}@example.invalid`,
                passwordHash: "synthetic-test-hash",
                organizationId: inactiveOrg.id,
                role: "STANDARD_USER",
                status: "ACTIVE"
            }
        });

        userIds.push(userInInactiveOrg.id);

        // TEST 1: Active user + active organization.
        const profile = await findAuthProfile({
            userId: activeUser.id,
            organizationId: activeOrg.id
        });

        assert.deepEqual(profile, {
            id: activeUser.id,
            name: activeUser.name,
            email: activeUser.email,
            activeOrganization: {
                id: activeOrg.id,
                name: activeOrg.name,
                role: activeUser.role
            }
        });

        // TEST 2: Wrong organization ID.
        const wrongOrgProfile = await findAuthProfile({
            userId: activeUser.id,
            organizationId: otherOrg.id
        });

        assert.equal(wrongOrgProfile, null);

        // TEST 3: Inactive user.
        const inactiveUserProfile = await findAuthProfile({
            userId: inactiveUser.id,
            organizationId: activeOrg.id
        });

        assert.equal(inactiveUserProfile, null);

        // TEST 4: Inactive organization.
        const inactiveOrgProfile = await findAuthProfile({
            userId: userInInactiveOrg.id,
            organizationId: inactiveOrg.id
        });

        assert.equal(inactiveOrgProfile, null);

        // TEST 5: Nonexistent user.
        const unknownProfile = await findAuthProfile({
            userId: randomUUID(),
            organizationId: activeOrg.id
        });

        assert.equal(unknownProfile, null);

        // TEST 6: Invalid UUID.
        const invalidProfile = await findAuthProfile({
            userId: "invalid-id",
            organizationId: activeOrg.id
        });

        assert.equal(invalidProfile, null);

        // TEST 7: Password hash is never returned.
        assert.equal(
            Object.hasOwn(profile, "passwordHash"),
            false
        );

    } finally {

        // Remove only our temporary test users.
        try {
            if (userIds.length > 0) {
                await prisma.user.deleteMany({
                    where: {
                        id: { in: userIds }
                    }
                });
            }

            // Remove only our temporary organizations.
            if (organizationIds.length > 0) {
                await prisma.organization.deleteMany({
                    where: {
                        id: { in: organizationIds }
                    }
                });
            }
        } finally {
            await prisma.$disconnect();
        }
    }
});
