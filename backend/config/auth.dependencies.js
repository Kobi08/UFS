
import {
    findUserByEmail,
    loadAuthContext
} from "../repository/user.repository.js";

import {
    createLoginService
} from "../service/auth.service.js";

import {
    generateAccessToken
} from "../utils/jwt.js";

import {
    getJwtSecret
} from "./jwt.config.js";

// Connect the service to the real user repository.
export const loginUser = createLoginService({
    userRepository: {
        findUserByEmail
    },

    loadAuthContext,

    issueAccessToken: (userId) => {
        return generateAccessToken(
            userId,
            getJwtSecret()
        );
    }
});
