
import { prisma } from "../database/prisma.js";

// Store a JWT identifier when the user logs out.
export async function revokeToken({ jti, userId, exp }) {

    if (typeof jti !== "string" || !jti.trim()) {
        throw new Error("A valid token ID is required.");
    }

    if (typeof userId !== "string" || !userId.trim()) {
        throw new Error("A valid user ID is required.");
    }

    if (!Number.isSafeInteger(exp) || exp <= 0) {
        throw new Error("A valid JWT expiration is required.");
    }

    // JWT exp is in seconds.
    // JavaScript Date expects milliseconds.
    const expiresAt = new Date(exp * 1000);

    // Upsert makes token revocation idempotent.
    // Repeating the operation won't create duplicates.
    return prisma.revokedToken.upsert({
        where: {
            jti
        },

        update: {},

        create: {
            jti,
            userId,
            expiresAt
        }
    });
}

// Check whether a JWT has previously been revoked.
export async function isTokenRevoked(jti) {

    if (typeof jti !== "string" || !jti.trim()) {
        throw new Error("A valid token ID is required.");
    }

    const revokedToken = await prisma.revokedToken.findUnique({
        where: {
            jti
        },
        select: {
            jti: true
        }
    });

    return revokedToken !== null;
}
