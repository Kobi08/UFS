import { prisma } from "../database/prisma.js";

export const categoryRepository = {
    findByIdInOrganization({ id, organizationId }) {
        return prisma.assetCategory.findFirst({
            where: { id, organizationId },
            select: { id: true, name: true }
        });
    },
    findManyInOrganization({ organizationId }) {
        return prisma.assetCategory.findMany({
            where: { organizationId },
            orderBy: { name: "asc" },
            select: { id: true, name: true }
        });
    }
};
