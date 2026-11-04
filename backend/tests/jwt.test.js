
import test from "node:test";
import assert from "node:assert/strict";

import {
    generateAccessToken,
    verifyAccessToken
} from "../utils/jwt.js";

// Test-only secret, never use this in production.
const TEST_SECRET =
    "test-only-secret-with-sufficient-length-1234567890";

test("JWT generation and verification works", () => {
    const token = generateAccessToken(
        "user_001",
        TEST_SECRET
    );

    const decoded = verifyAccessToken(
        token,
        TEST_SECRET
    );

    assert.equal(decoded.sub, "user_001");
    assert.equal(decoded.iss, "unicore-api");
    assert.equal(decoded.aud, "unicore-client");
    assert.ok(decoded.jti);
    assert.ok(decoded.exp > decoded.iat);
});

test("JWT verification rejects an incorrect secret", () => {
    const token = generateAccessToken(
        "user_001",
        TEST_SECRET
    );

    assert.throws(() => {
        verifyAccessToken(
            token,
            "another-test-secret-with-sufficient-length-123"
        );
    });
});

test("JWT verification rejects an invalid token", () => {
    assert.throws(() => {
        verifyAccessToken(
            "invalid.token.value",
            TEST_SECRET
        );
    });
});
