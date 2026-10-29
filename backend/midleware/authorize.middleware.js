import { ApiError } from "../utils/apiError.js";
import { hasPermission } from "../common/permissions.js";

export function requirePermission(permission) {

    return (req, res, next) => {

        // The authentication layer must provide trusted user context.
        if (!req.user?.id || !req.user?.organizationId) {
            return next(
                new ApiError(
                    401,
                    "AUTHENTICATION_REQUIRED",
                    "Authentication is required."
                )
            );
        }

        const role = req.user.role;

        if (!hasPermission(role, permission)) {
            return next(
                new ApiError(
                    403,
                    "FORBIDDEN",
                    "You do not have permission to perform this action."
                )
            );
        }

        next();
    };
}


