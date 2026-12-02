import { prisma } from "../database/prisma.js";

export const locationRepository = {
    findByIdInOrganization({ id, organizationId }) {
        return prisma.location.findFirst({
            where: { id, organizationId },
            select: { id: true, name: true }
        });
    },
    findManyInOrganization({ organizationId }) {
        return prisma.location.findMany({
            where: { organizationId },
            orderBy: { name: "asc" },
            select: { id: true, name: true }
        });
    }
};
