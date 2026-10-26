
import { ApiError } from "../utils/apiError.js";

export function notFoundHandler(req, res, next) {
    next(
        new ApiError(
            404,
            "ROUTE_NOT_FOUND",
            "The requested endpoint was not found."
        )
    );
}
