
import test from "node:test";
import assert from "node:assert/strict";
import * as argon2 from "argon2";

import { verifyCredentials } from "../service/auth.service.js";

test("Valid credentials return user information", async () => {

    const passwordHash = await argon2.hash("test-password");

    const fakeRepository = {
        findUserByEmail: async (email) => ({
            id: "user_001",
            name: "Demo Student",
            email,
            passwordHash
        })
    };

    const result = await verifyCredentials(
        {
            email: "student@example.com",
            password: "test-password"
        },
        fakeRepository
    );

    assert.deepEqual(result, {
        id: "user_001",
        name: "Demo Student",
        email: "student@example.com"
    });
});

test("Wrong password returns null", async () => {

    const passwordHash = await argon2.hash("correct-password");

    const fakeRepository = {
        findUserByEmail: async () => ({
            id: "user_001",
            passwordHash
        })
    };

    const result = await verifyCredentials(
        {
            email: "student@example.com",
            password: "wrong-password"
        },
        fakeRepository
    );

    assert.equal(result, null);
});

test("Unknown user returns null", async () => {

    const fakeRepository = {
        findUserByEmail: async () => null
    };

    const result = await verifyCredentials(
        {
            email: "unknown@example.com",
            password: "test-password"
        },
        fakeRepository
    );

    assert.equal(result, null);
});
