import { Router } from "express";
import { assetController } from "../config/assets.dependencies.js";
import { validateParams } from "../midleware/validateParams.middleware.js";
import { publicQrParamsSchema } from "../validation/asset.validation.js";

export const publicAssetRoutes = Router();

// Public *identification* only. No auth bypass for /api/v1/assets.
publicAssetRoutes.get("/:qrToken",
    validateParams(publicQrParamsSchema),
    assetController.getPublicAssetByQrToken);
