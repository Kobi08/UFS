const test = require("node:test");
const request = require("supertest");
const app = require("../app");

test("GET /api/v1/assets rejects unauthenticated users" , async () =>{
        await request(app)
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