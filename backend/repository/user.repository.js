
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


export async function findAuthProfile({
    userId,
    organizationId
}) {
    // Prevent missing or malformed IDs from reaching Prisma.
    const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (
        !uuidPattern.test(userId ?? "") ||
        !uuidPattern.test(organizationId ?? "")
    ) {
        return null;
    }

    const user = await prisma.user.findFirst({
        where: {
            id: userId,

            // Only retrieve a user from this organization.
            organizationId,

            // User must be active.
            status: "ACTIVE",

            // Organization must also be active.
            organization: {
                is: {
                    status: "ACTIVE"
                }
            }
        },

        select: {
            id: true,
            name: true,
            email: true,
            role: true,

            organization: {
                select: {
                    id: true,
                    name: true
                }
            }
        }
    });

    // Missing user, incorrect organization, or inactive status.
    if (!user) {
        return null;
    }

    return {
        id: user.id,
        name: user.name,
        email: user.email,

        activeOrganization: {
            id: user.organization.id,
            name: user.organization.name,
            role: user.role
        }
    };
}
