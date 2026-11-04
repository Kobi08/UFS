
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

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function loadAuthContext(userId) {

      if (
        typeof userId !== "string" ||
        !UUID_PATTERN.test(userId)
    ) {
        return null;
    }
    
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
