import test from "node:test";
import supertest from "supertest";
import { app } from "../app.js";

test("GET /api/v1/health returns health status", async () => {

  await supertest(app)
    .get("/api/v1/health")
    .expect(200)
    .expect(
      {
        status: "active",
        service: "unicore-backend"

      }
    );


});