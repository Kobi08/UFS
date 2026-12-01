import { assetRepository } from "../repository/asset.repository.js";
import { categoryRepository } from "../repository/category.repository.js";
import { locationRepository } from "../repository/location.repository.js";
import { createAssetService } from "../service/asset.service.js";
import { createAssetController } from "../controller/asset.controller.js";

const assetService = createAssetService({
    assetRepository, categoryRepository, locationRepository
});
export const assetController = createAssetController({ assetService });
