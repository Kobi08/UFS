import test from "node:test";
import supertest from "supertest";
import { app } from "../app.js";

test("GET /api/v1/assets rejects unauthenticated users", async () => {
    await supertest(app)
        .get("/api/v1/assets")
        .expect(401)
        .expect(
            {
                error: {
                    code: "AUTHENTICATION_REQUIRED",
                    message: "Authentication is required to access assets."
                }
            }
        )
});