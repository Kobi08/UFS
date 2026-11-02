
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


