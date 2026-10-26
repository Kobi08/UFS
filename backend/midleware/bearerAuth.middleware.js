
export function createBearerAuth({
    verifyToken,
    loadAuthContext,
    isTokenRevoked
}) {

    return async function bearerAuth(req, res, next) {

        function rejectRequest() {
            return res.status(401).json({
                error: {
                    code: "AUTHENTICATION_REQUIRED",
                    message: "Authentication is required to access assets."
                }
            });
        }

        // Step 1: Extract the Bearer token
        const authorization = req.get("authorization");

        const match = /^Bearer ([^\s]+)$/i.exec(
            authorization ?? ""
        );

        if (!match) {
            return rejectRequest();
        }

        const token = match[1];

        // Step 2: Verify the JWT
        let payload;

        try {
            payload = await verifyToken(token);
        } catch {
            return rejectRequest();
        }

        if (
            !payload ||
            typeof payload.sub !== "string" ||
            !payload.sub ||
            typeof payload.jti !== "string" ||
            !payload.jti ||
            typeof payload.exp !== "number"
        ) {
            return rejectRequest();
        }

        try {
            // Step 3: Check whether token was revoked
            const revoked = await isTokenRevoked(payload.jti);

            if (revoked) {
                return rejectRequest();
            }

            // Step 4: Retrieve verified current account context
            const context = await loadAuthContext(payload.sub);

            if (
                !context ||
                context.userId !== payload.sub ||
                !context.organizationId ||
                !context.role
            ) {
                return rejectRequest();
            }

            // Step 5: Attach trusted context
            req.user = {
                id: context.userId,
                organizationId: context.organizationId,
                role: context.role
            };

            req.auth = {
                jti: payload.jti,
                exp: payload.exp
            };

            next();

        } catch (error) {
            next(error);
        }
    };
}
