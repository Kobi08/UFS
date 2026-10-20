
const test = require("node:test");
const request = require("supertest");
const app = require("../app");

test("GET /api/v1/health returns health status", async () => {

    await request(app)
      .get("/api/v1/health")
      .expect(200)
      .expect(
        {
            status: "active",
            service: "unicore-backend"

        }
      );


});