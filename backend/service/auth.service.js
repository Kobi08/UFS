import * as argon2 from "argon2";


export async function verifyCredentials({ email, password }, { findUserByEmail }) {

    const user = await findUserByEmail(email);

    if (!user || !user.passwordHash) {
        return null;
    }

    const passwordMatches = await argon2.verify(user.passwordHash, password)

    if (!passwordMatches) {
        return null;
    }

    return {
        id: user.id,
        name: user.name,
        email: user.email
    };
}