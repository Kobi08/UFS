
import { assetRepository } from "../repository/asset.repository.js";

import { createAssetService } from "../service/asset.service.js";

import { createAssetController } from "../controller/asset.controller.js";

const assetService = createAssetService({
    assetRepository
});

export const assetController = createAssetController({
    assetService
});
