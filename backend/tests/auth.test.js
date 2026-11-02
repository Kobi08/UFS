import test from "node:test";
import supertest from "supertest";
import { app } from "../app.js";
import assert from "node:assert/strict";



// test("POST /api/v1/auth/login is not implemented yet", async () => {
//     await supertest(app)
//         .post("/api/v1/auth/login")
//         .send({
//             email: "student@example.com",
//             password: "example-password"
//         })
//         .expect(501)
//         .expect({
//             error: {
//                 code: "NOT_IMPLEMENTED",
//                 message: "Authentication is not implemented yet."
//             }
//         });
// });


test("Login rejects invalid email", async () => {

    await supertest(app)
        .post("/api/v1/auth/login")
        .send({
            email: "invalid-email",
            password: "mypassword"
        })
        .expect(400);

});

test("Login rejects missing password", async () => {

    await supertest(app)
        .post("/api/v1/auth/login")
        .send({
            email: "student@gmail.com"
        })
        .expect(400);

});

test("Login rejects invalid password type", async () => {

    await supertest(app)
        .post("/api/v1/auth/login")
        .send({
            email: "student@gmail.com",
            password: 12345
        })
        .expect(400);

});

test("Login rejects unexpected fields", async () => {

    const response = await supertest(app)
        .post("/api/v1/auth/login")
        .send({
            email: "student@gmail.com",
            password: "mypassword",
            role: "ADMIN"
        })
        .expect(400);

   

    assert.equal(
        response.body.error.code,
        "VALIDATION_ERROR"
    );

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