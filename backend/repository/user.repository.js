
import { prisma } from "../database/prisma.js";

export async function findUserByEmail(email) {
    return prisma.user.findUnique({
        where: {
            email: email
        },
        select: {
            id: true,
            name: true,
            email: true,
            passwordHash: true
        }
    });
}

export async function loadAuthContext(userId) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            status: true,
            role: true,
            organizationId: true,
            organization: {
                select: {
                    status: true
                }
            }
        }
    });

    if (
        !user ||
        user.status !== "ACTIVE" ||
        user.organization.status !== "ACTIVE"
    ) {
        return null;
    }

    return {
        userId: user.id,
        organizationId: user.organizationId,
        role: user.role
    };

}
