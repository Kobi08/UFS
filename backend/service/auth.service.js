import * as argon2 from "argon2";
import { ApiError } from "../utils/apiError.js";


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


function invalidCredentialsError() {
    return new ApiError(
        401,
        "INVALID_CREDENTIALS",
        "Invalid email or password."
    );
}

export function createLoginService({
    userRepository,
    loadAuthContext,
    issueAccessToken
}) {

    return async function loginUser({ email, password }) {

        // Verify credentials using our existing service function.
        const user = await verifyCredentials(
            { email, password },
            userRepository
        );

        if (!user) {
            throw invalidCredentialsError();
        }

        // Check current account and organization access.
        const context = await loadAuthContext(user.id);

        if (
            !context ||
            context.userId !== user.id ||
            !context.organizationId ||
            !context.role
        ) {
            throw invalidCredentialsError();
        }

        // Only issue a token after all checks succeed.
        const accessToken = await issueAccessToken(user.id);

        return {
            accessToken,
            tokenType: "Bearer",
            expiresIn: 900,
            user
        };
    };
}
