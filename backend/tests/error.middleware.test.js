
import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";

import { app } from "../app.js";
import { ApiError } from "../utils/apiError.js";
import { errorHandler } from "../midleware/error.middleware.js";

test("Unknown endpoint returns JSON 404", async () => {
    await request(app)
        .get("/api/v1/unknown-endpoint")
        .expect(404)
        .expect({
            error: {
                code: "ROUTE_NOT_FOUND",
                message: "The requested endpoint was not found."
            }
        });
});

test("ApiError returns the expected status and message", async () => {
    const testApp = express();

    testApp.get("/error", (req, res, next) => {
        next(
            new ApiError(
                409,
                "TEST_CONFLICT",
                "A conflict occurred."
            )
        );
    });

    testApp.use(errorHandler);

    await request(testApp)
        .get("/error")
        .expect(409)
        .expect({
            error: {
                code: "TEST_CONFLICT",
                message: "A conflict occurred."
            }
        });
});

test("Unexpected errors return safe HTTP 500", async () => {
    const testApp = express();

    testApp.get("/error", (req, res, next) => {
        next(new Error("Private internal details"));
    });

    testApp.use(errorHandler);

    const response = await request(testApp)
        .get("/error")
        .expect(500);

    assert.equal(
        response.body.error.code,
        "INTERNAL_SERVER_ERROR"
    );

    assert.equal(
        JSON.stringify(response.body).includes("Private internal details"),
        false
    );
});

test("Malformed JSON returns HTTP 400", async () => {
    await request(app)
        .post("/api/v1/auth/login")
        .set("Content-Type", "application/json")
        .send('{"email":')
        .expect(400)
        .expect({
            error: {
                code: "INVALID_JSON",
                message: "Request body must contain valid JSON."
            }
        });
});
