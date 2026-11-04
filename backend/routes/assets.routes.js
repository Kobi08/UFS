import express from "express"
import { bearerAuth } from "../config/auth.protected.dependencies.js";
import { assetController } from "../config/assets.dependencies.js";
import { requirePermission } from "../midleware/authorize.middleware.js";
import { validateQuery } from "../midleware/validateQuery.middleware.js";
import { validateBody } from "../midleware/validate.middleware.js";
import { assetListQuerySchema } from "../validation/asset.validation.js";
import { createAssetBodySchema } from "../validation/asset.validation.js";
import { PERMISSIONS } from "../common/permissions.js";
import { requireAuth } from "../midleware/requireAuth.js";
import { listAssets } from "../controller/asset.controller.js";

export const assetsRoutes = express.Router()


assetsRoutes.get(
    "/",
    bearerAuth,
    requirePermission(PERMISSIONS.VIEW_ASSETS),
    validateQuery(assetListQuerySchema),
    assetController.listAssets
); 

assetsRoutes.post(
    "/",
    bearerAuth,
    requirePermission(PERMISSIONS.CREATE_ASSETS),
    validateBody(createAssetBodySchema),
    assetController.createAsset
);