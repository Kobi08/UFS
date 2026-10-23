const test = require("node:test");
const request = require("supertest");
const app = require("../app");

test("POST /api/v1/auth/login is not implemented yet" ,async () => {
        await request(app)
            .post("/api/v1/auth/login")
            .send({
                email: "student@example.com",
                password: "example-password"
            })
            .expect(501)
            .expect({
                 error: {
                    code: "NOT_IMPLEMENTED",
                    message: "Authentication is not implemented yet."
            }
            });
});

test("GET /api/v1/auth/me requires authentication", async () => {
    await request(app)
        .get("/api/v1/auth/me")
        .expect(401);
});

test("POST /api/v1/auth/logout requires authentication", async () => {
    await request(app)
        .post("/api/v1/auth/logout")
        .expect(401);
});