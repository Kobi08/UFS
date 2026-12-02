import { prisma } from "../database/prisma.js";
import { DuplicateAssetCodeError } from "../common/asset.errors.js";

const assetSelect = {
    id: true, organizationId: true, assetCode: true, name: true,
    description: true, categoryId: true, locationId: true,
    operationalStatus: true, manufacturer: true, model: true,
    serialNumber: true, qrToken: true, imageMimeType: true,
    imageUpdatedAt: true, createdAt: true, updatedAt: true,
    category: { select: { id: true, name: true } },
    location: { select: { id: true, name: true } }
};

function assetWhere(filters) {
    const { organizationId, search, operationalStatus, categoryId, locationId } = filters;
    if (!organizationId) throw new Error("Asset repository requires organizationId.");
    return {
        organizationId,
        ...(operationalStatus ? { operationalStatus } : {}),
        ...(categoryId ? { categoryId } : {}),
        ...(locationId ? { locationId } : {}),
        ...(search ? {
            OR: [
                { name: { contains: search, mode: "insensitive" } },
                { assetCode: { contains: search, mode: "insensitive" } }
            ]
        } : {})
    };
}

export const assetRepository = {
    findMany({ filters, skip, take }) {
        return prisma.asset.findMany({
            where: assetWhere(filters),
            skip, take, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            select: assetSelect
        });
    },
    count({ filters }) {
        return prisma.asset.count({ where: assetWhere(filters) });
    },
    // A QR token identifies an asset, but never authorizes a protected operation.
    // Public response contains ONLY the explicitly approved fields.
    findPublicByQrToken({ qrToken }) {
        return prisma.asset.findUnique({
            where: { qrToken },
            select: {
                name: true,
                assetCode: true,
                operationalStatus: true
            }
        });
    },
    findByIdInOrganization({ id, organizationId }) {
        return prisma.asset.findFirst({
            where: { id, organizationId },
            select: assetSelect
        });
    },
    async create({ data }) {
        try {
            return await prisma.asset.create({ data, select: assetSelect });
        } catch (error) {
            const target = error?.meta?.target;
            const matchesAssetCode = Array.isArray(target)
                ? target.includes("assetCode")
                : String(target || "").includes("organizationId_assetCode");
            if (error?.code === "P2002" && matchesAssetCode) {
                throw new DuplicateAssetCodeError();
            }
            throw error;
        }
    },
    async updateDetails({ id, organizationId, data }) {
        try {
            const result = await prisma.asset.updateMany({
                where: { id, organizationId }, data
            });
            if (result.count !== 1) return null;
            return this.findByIdInOrganization({ id, organizationId });
        } catch (error) {
            const target = error?.meta?.target;
            const codeDuplicate = error?.code === "P2002" && (
                Array.isArray(target)
                    ? target.includes("assetCode")
                    : String(target || "").includes("organizationId_assetCode")
            );
            if (codeDuplicate) throw new DuplicateAssetCodeError();
            throw error;
        }
    },
    // Compare the current status when updating to avoid a stale concurrent write.
    async updateOperationalStatus({ id, organizationId, expectedStatus, operationalStatus }) {
        const result = await prisma.asset.updateMany({
            where: { id, organizationId, operationalStatus: expectedStatus },
            data: { operationalStatus }
        });
        if (result.count !== 1) return null;
        return this.findByIdInOrganization({ id, organizationId });
    },
    findStoredImage({ id, organizationId }) {
        return prisma.asset.findFirst({
            where: { id, organizationId },
            select: { imageFileName: true, imageMimeType: true }
        });
    },
    async updateImageMetadata({ id, organizationId, imageFileName, imageMimeType }) {
        const updated = await prisma.asset.updateMany({
            where: { id, organizationId },
            data: { imageFileName, imageMimeType, imageUpdatedAt: new Date() }
        });
        if (updated.count !== 1) return null;
        return this.findByIdInOrganization({ id, organizationId });
    }
};
