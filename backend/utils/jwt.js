
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";

export function generateAccessToken(userId, secret) {
    return jwt.sign(
        {},
        secret,
        {
            algorithm: "HS256",
            subject: userId,
            jwtid: randomUUID(),
            issuer: "unicore-api",
            audience: "unicore-client",
            expiresIn: "15m"
        }
    );
}


export function verifyAccessToken(token, secret) {
    const decoded = jwt.verify(token, secret, {
        algorithms: ["HS256"],
        issuer: "unicore-api",
        audience: "unicore-client"
    });

    if (typeof decoded === "string") {
        throw new Error("Invalid token payload.");
    }

    return decoded;
}
