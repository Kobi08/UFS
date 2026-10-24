function sendNotImplemented(res) {
    return res.status(501).json({
        error: {
            code: "NOT_IMPLEMENTED",
            message: "Authentication is not implemented yet."
        }
    });
}

export function login(req,res) {
    return sendNotImplemented(res);
}

export function getMe(req,res) {
    return sendNotImplemented(res);
}

export function logout(req,res) {
    return sendNotImplemented(res);
}




