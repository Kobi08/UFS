import express from "express";
import { bearerAuth } from "../config/auth.protected.dependencies.js";
import { requirePermission } from "../midleware/authorize.middleware.js";
import { validateQuery } from "../midleware/validateQuery.middleware.js";
import { validateBody } from "../midleware/validate.middleware.js";
import { assetListQuerySchema, createAssetBodySchema } from "../validation/asset.validation.js";
import { PERMISSIONS } from "../common/permissions.js";
import { ApiError } from "../utils/apiError.js";

export const assetsRoutes = express.Router();

// Temporary mid-evaluation gate: the Asset Prisma repository is not yet in Git.
// Keep existing asset service/controller/tests; restore real wiring after Member 3's PR.
// Never return synthetic demo assets from the live API.
function assetPersistencePending(req, res, next) {
    return next(new ApiError(503, "ASSET_PERSISTENCE_NOT_READY",
        "Asset database integration is pending."));
}

assetsRoutes.get("/", bearerAuth, requirePermission(PERMISSIONS.VIEW_ASSETS),
    validateQuery(assetListQuerySchema), assetPersistencePending);

assetsRoutes.post("/", bearerAuth, requirePermission(PERMISSIONS.CREATE_ASSETS),
    validateBody(createAssetBodySchema), assetPersistencePending);
