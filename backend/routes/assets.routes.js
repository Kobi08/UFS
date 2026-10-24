import express from "express"
import { requireAuth } from "../midleware/requireAuth.js";
import { listAssets } from "../controller/assets.controller.js";

export const assetsRoutes = express.Router()


assetsRoutes.get("/", requireAuth, listAssets)

