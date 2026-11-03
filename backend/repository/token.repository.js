
// import { prisma } from "../database/prisma.js";

// export async function isTokenRevoked(jti) {
//     const token = await prisma.revokedToken.findUnique({
//         where: { jti },
//         select: { jti: true }
//     });

//     return token !== null;
// }

// export async function revokeToken({ jti, exp }) {
//     await prisma.revokedToken.upsert({
//         where: { jti },

//         create: {
//             jti,
//             expiresAt: new Date(exp * 1000)
//         },

//         update: {}
//     });
// }
