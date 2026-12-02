import { ApiError } from "../utils/apiError.js";
import { saveAssetImage, loadAssetImage, removeAssetImage } from "../utils/assetImageStorage.js";
import {
    PERMISSIONS,
    hasPermission
} from "../common/permissions.js";

import {
    DuplicateAssetCodeError
} from "../common/asset.errors.js";



export function createAssetService({ assetRepository,categoryRepository,locationRepository }) {

    /**
 * @param {object} options
 * @param {object} options.auth
 * @param {string} [options.auth.organizationId]
 * @param {object} [options.query]
 * @param {number} [options.query.page]
 * @param {number} [options.query.limit]
 * @param {string} [options.query.search]
 * @param {string} [options.query.status]
 * @param {string} [options.query.categoryId]
 * @param {string} [options.query.locationId]
 */

    async function listAssets({ auth, query = {} }) {

        // Organization must come from trusted authentication.
        if (!auth?.organizationId) {
            throw new ApiError(
                401,
                "AUTHENTICATION_REQUIRED",
                "Authentication is required."
            );
        }

        const {
            page = 1,
            limit = 10,
            search,
            status,
            categoryId,
            locationId
        } = query;

        // Basic defensive checks.
        if (
            !Number.isSafeInteger(page) || page < 1 ||
            !Number.isSafeInteger(limit) || limit < 1 ||
            !Number.isSafeInteger((page - 1) * limit)
        ) {
            throw new ApiError(
                400,
                "VALIDATION_ERROR",
                "Invalid pagination parameters."
            );
        }

        // These filters must apply to BOTH database queries.
        const filters = {
            organizationId: auth.organizationId
        };

        if (search?.trim()) {
            filters.search = search.trim();
        }

        if (status) {
            filters.operationalStatus = status;
        }

        if (categoryId) {
            filters.categoryId = categoryId;
        }

        if (locationId) {
            filters.locationId = locationId;
        }

        const skip = (page - 1) * limit;

        const [assets, total] = await Promise.all([
            assetRepository.findMany({
                filters,
                skip,
                take: limit
            }),

            assetRepository.count({
                filters
            })
        ]);

        //instead we can tell it like,
        //const assets = await asstrepository.findMany({...}),
        // but it will execute it sequentialy first it will wait for find.many then it will wait for total.
        // so parallel execution using promise.all()

        return {
            data: assets,
            meta: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        };
    }

    
async function createAsset({ auth, data }) {

    // 1. Require trusted authenticated user context.
    if (!auth?.userId || !auth?.organizationId) {
        throw new ApiError(
            401,
            "AUTHENTICATION_REQUIRED",
            "Authentication is required."
        );
    }

    // 2. Verify asset creation permission.
    if (!hasPermission(auth.role, PERMISSIONS.CREATE_ASSETS)) {
        throw new ApiError(
            403,
            "FORBIDDEN",
            "You do not have permission to create assets."
        );
    }

    const organizationId = auth.organizationId;

    // 3. Confirm both references belong to this organization.
    const [category, location] = await Promise.all([
        categoryRepository.findByIdInOrganization({
            id: data.categoryId,
            organizationId
        }),

        locationRepository.findByIdInOrganization({
            id: data.locationId,
            organizationId
        })
    ]);

    if (!category) {
        throw new ApiError(
            400,
            "INVALID_CATEGORY",
            "Invalid asset category."
        );
    }

    if (!location) {
        throw new ApiError(
            400,
            "INVALID_LOCATION",
            "Invalid asset location."
        );
    }

    // 4. Persist using the trusted organization ID.
    try {
        const asset = await assetRepository.create({
            data: {
                ...data,
                organizationId
            }
        });

        return asset;

    } catch (error) {

        if (error instanceof DuplicateAssetCodeError) {
            throw new ApiError(
                409,
                "ASSET_CODE_CONFLICT",
                "Asset code already exists in this organization."
            );
        }

        throw error;
    }
}



    async function getAssetById({ auth, assetId }) {
        if (!auth?.organizationId) {
            throw new ApiError(401, "AUTHENTICATION_REQUIRED", "Authentication is required.");
        }
        const asset = await assetRepository.findByIdInOrganization({
            id: assetId, organizationId: auth.organizationId
        });
        if (!asset) {
            throw new ApiError(404, "ASSET_NOT_FOUND", "Asset not found.");
        }
        return asset;
    }

    // Read-only reference records required to register an asset.
    // Both queries are always scoped to the authenticated organization.
    async function listAssetOptions({ auth }) {
        if (!auth?.organizationId) {
            throw new ApiError(401, "AUTHENTICATION_REQUIRED", "Authentication is required.");
        }
        const [categories, locations] = await Promise.all([
            categoryRepository.findManyInOrganization({ organizationId: auth.organizationId }),
            locationRepository.findManyInOrganization({ organizationId: auth.organizationId })
        ]);
        return { categories, locations };
    }


    async function replaceAssetImage({ auth, assetId, data, contentType }) {
        if (!auth?.userId || !auth?.organizationId) {
            throw new ApiError(401, "AUTHENTICATION_REQUIRED", "Authentication is required.");
        }
        if (!hasPermission(auth.role, PERMISSIONS.CREATE_ASSETS)) {
            throw new ApiError(403, "FORBIDDEN", "Only asset managers can upload images.");
        }
        await getAssetById({ auth, assetId });
        const previous = await assetRepository.findStoredImage({
            id: assetId, organizationId: auth.organizationId
        });
        const saved = await saveAssetImage({ data, contentType });
        try {
            const updated = await assetRepository.updateImageMetadata({
                id: assetId, organizationId: auth.organizationId,
                imageFileName: saved.fileName, imageMimeType: saved.mimeType
            });
            if (!updated) {
                throw new ApiError(404, "ASSET_NOT_FOUND", "Asset not found.");
            }
            if (previous?.imageFileName && previous.imageFileName !== saved.fileName) {
                try {
                    await removeAssetImage(previous.imageFileName);
                } catch (error) {
                    console.warn("Could not remove replaced asset image:", error.message);
                }
            }
            return updated;
        } catch (error) {
            await removeAssetImage(saved.fileName);
            throw error;
        }
    }

    async function readAssetImage({ auth, assetId }) {
        if (!auth?.organizationId) {
            throw new ApiError(401, "AUTHENTICATION_REQUIRED", "Authentication is required.");
        }
        const current = await assetRepository.findStoredImage({
            id: assetId, organizationId: auth.organizationId
        });
        if (!current) {
            throw new ApiError(404, "ASSET_NOT_FOUND", "Asset not found.");
        }
        if (!current.imageFileName || !current.imageMimeType) {
            throw new ApiError(404, "ASSET_IMAGE_NOT_FOUND", "Asset has no image.");
        }
        return {
            mimeType: current.imageMimeType,
            data: await loadAssetImage(current.imageFileName)
        };
    }

    function requireAssetEditor(auth) {
        if (!auth?.userId || !auth?.organizationId) {
            throw new ApiError(401, "AUTHENTICATION_REQUIRED", "Authentication is required.");
        }
        if (!hasPermission(auth.role, PERMISSIONS.EDIT_ASSETS)) {
            throw new ApiError(403, "FORBIDDEN", "You do not have permission to edit assets.");
        }
    }

    async function updateAsset({ auth, assetId, data }) {
        requireAssetEditor(auth);
        // Never reveal an asset from another organization; both reads and writes are scoped.
        await getAssetById({ auth, assetId });
        const organizationId = auth.organizationId;
        if (data.categoryId !== undefined) {
            const category = await categoryRepository.findByIdInOrganization({
                id: data.categoryId, organizationId
            });
            if (!category) {
                throw new ApiError(400, "INVALID_CATEGORY", "Invalid asset category.");
            }
        }
        if (data.locationId !== undefined) {
            const location = await locationRepository.findByIdInOrganization({
                id: data.locationId, organizationId
            });
            if (!location) {
                throw new ApiError(400, "INVALID_LOCATION", "Invalid asset location.");
            }
        }
        try {
            const asset = await assetRepository.updateDetails({
                id: assetId, organizationId, data
            });
            if (!asset) {
                throw new ApiError(404, "ASSET_NOT_FOUND", "Asset not found.");
            }
            return asset;
        } catch (error) {
            if (error instanceof DuplicateAssetCodeError) {
                throw new ApiError(409, "ASSET_CODE_CONFLICT",
                    "Asset code already exists in this organization.");
            }
            throw error;
        }
    }

    async function updateAssetStatus({ auth, assetId, operationalStatus }) {
        requireAssetEditor(auth);
        const current = await getAssetById({ auth, assetId });
        // API contract: RETIRED means permanently withdrawn, not deleted.
        if (current.operationalStatus === "RETIRED" &&
            operationalStatus !== "RETIRED") {
            throw new ApiError(409, "ASSET_RETIRED",
                "A retired asset cannot be returned to service.");
        }
        if (current.operationalStatus === operationalStatus) return current;
        const asset = await assetRepository.updateOperationalStatus({
            id: assetId,
            organizationId: auth.organizationId,
            expectedStatus: current.operationalStatus,
            operationalStatus
        });
        if (!asset) {
            throw new ApiError(409, "ASSET_STATUS_CONFLICT",
                "Asset status changed. Refresh the page and try again.");
        }
        return asset;
    }

    async function getPublicAssetByQrToken({ qrToken }) {
        // This public read deliberately omits IDs, org details, photos, QR token,
        // serial number, locations, internal notes and user information.
        const asset = await assetRepository.findPublicByQrToken({ qrToken });
        if (!asset) {
            throw new ApiError(404, "ASSET_NOT_FOUND", "Asset not found.");
        }
        return {
            name: asset.name,
            assetCode: asset.assetCode,
            operationalStatus: asset.operationalStatus
        };
    }

    return { listAssets, createAsset, getAssetById, listAssetOptions,
        replaceAssetImage, readAssetImage, updateAsset, updateAssetStatus,
        getPublicAssetByQrToken };
}
