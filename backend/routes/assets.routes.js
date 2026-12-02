import express from "express";
import { bearerAuth } from "../config/auth.protected.dependencies.js";
import { assetController } from "../config/assets.dependencies.js";
import { requirePermission } from "../midleware/authorize.middleware.js";
import { validateQuery } from "../midleware/validateQuery.middleware.js";
import { validateBody } from "../midleware/validate.middleware.js";
import { validateParams } from "../midleware/validateParams.middleware.js";
import {
    assetListQuerySchema, createAssetBodySchema, assetIdParamsSchema,
    updateAssetBodySchema, updateAssetStatusBodySchema
} from "../validation/asset.validation.js";
import { PERMISSIONS } from "../common/permissions.js";

export const assetsRoutes = express.Router();

assetsRoutes.get("/", bearerAuth,
    requirePermission(PERMISSIONS.VIEW_ASSETS),
    validateQuery(assetListQuerySchema), assetController.listAssets);

assetsRoutes.get("/options", bearerAuth,
    requirePermission(PERMISSIONS.VIEW_ASSETS), assetController.listAssetOptions);

assetsRoutes.get("/:assetId", bearerAuth,
    requirePermission(PERMISSIONS.VIEW_ASSETS),
    validateParams(assetIdParamsSchema), assetController.getAssetById);

assetsRoutes.post("/", bearerAuth,
    requirePermission(PERMISSIONS.CREATE_ASSETS),
    validateBody(createAssetBodySchema), assetController.createAsset);

assetsRoutes.patch("/:assetId", bearerAuth,
    requirePermission(PERMISSIONS.EDIT_ASSETS),
    validateParams(assetIdParamsSchema),
    validateBody(updateAssetBodySchema), assetController.updateAsset);

assetsRoutes.patch("/:assetId/status", bearerAuth,
    requirePermission(PERMISSIONS.EDIT_ASSETS),
    validateParams(assetIdParamsSchema),
    validateBody(updateAssetStatusBodySchema), assetController.updateAssetStatus);

const imageParser = express.raw({ type: "image/*", limit: "3mb" });

assetsRoutes.get("/:assetId/image", bearerAuth,
    requirePermission(PERMISSIONS.VIEW_ASSETS),
    validateParams(assetIdParamsSchema), assetController.getAssetImage);

assetsRoutes.put("/:assetId/image", bearerAuth,
    requirePermission(PERMISSIONS.CREATE_ASSETS),
    validateParams(assetIdParamsSchema), imageParser, assetController.putAssetImage);
