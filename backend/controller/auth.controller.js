import { ApiError } from "../utils/apiError.js";



function sendNotImplemented(next) {
    return next(new ApiError(
        501,
        "NOT_IMPLEMENTED",
        "Authentication is not implemented yet."
    ));
}

export function login(req,res,next) {
    return sendNotImplemented(next);
}

export function getMe(req,res,next) {
    return sendNotImplemented(next);
}

export function logout(req,res,next) {
    return sendNotImplemented(next);
}




