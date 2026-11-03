
// import {
//     loadAuthContext,
//     findAuthProfile
// } from "../repository/user.repository.js";

// import {
//     isTokenRevoked,
//     revokeToken
// } from "../repository/token.repository.js";

// import {
//     verifyAccessToken
// } from "../utils/jwt.js";

// import {
//     getJwtSecret
// } from "./jwt.config.js";

// import {
//     createBearerAuth
// } from "../midleware/bearerAuth.middleware.js";

// import {
//     createMeService,
//     createLogoutService
// } from "../service/auth.service.js";

// export const bearerAuth = createBearerAuth({
//     verifyToken: (token) =>
//         verifyAccessToken(token, getJwtSecret()),

//     loadAuthContext,
//     isTokenRevoked
// });

// export const getCurrentUser = createMeService({
//     findAuthProfile
// });

// export const logoutCurrentToken = createLogoutService({
//     revokeToken
// });
