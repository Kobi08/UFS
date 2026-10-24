import test from "node:test";
import supertest from "supertest";
import { app } from "../app.js";



test("POST /api/v1/auth/login is not implemented yet", async () => {
    await supertest(app)
        .post("/api/v1/auth/login")
        .send({
            email: "student@example.com",
            password: "example-password"
        })
        .expect(501)
        // .expect({
        //     error: {
        //         code: "NOT_IMPLEMENTED",
        //         message: "Authentication is not implemented yet."
        //     }
        // });
});

test("GET /api/v1/auth/me requires authentication", async () => {
    await supertest(app)
        .get("/api/v1/auth/me")
        .expect(401);
});

test("POST /api/v1/auth/logout requires authentication", async () => {
    await supertest(app)
        .post("/api/v1/auth/logout")
        .expect(401);
});