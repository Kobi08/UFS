import { ApiError } from "../utils/apiError.js";


export function errorHandler(err, req, res, next) {

    if (res.headersSent) {
        return next(err);
    }

    // Handle malformed JSON request bodies
    if (err.type === "entity.parse.failed" && err.status === 400) {
        return res.status(400).json({
            error: {
                code: "INVALID_JSON",
                message: "Request body must contain valid JSON."
            }
        });
    }

    if (err.type === "entity.too.large" || err.status === 413) {
        return res.status(413).json({
            error: {
                code: "IMAGE_TOO_LARGE",
                message: "Uploaded request body exceeds the 3 MB asset photo limit."
            }
        });
    }

    // Handle expected application errors
    if (err instanceof ApiError) {
        return res.status(err.statusCode).json({
            error: {
                code: err.code,
                message: err.message
            }
        });
    }

    // Unexpected errors: log server-side only
    console.error("Unexpected API error:", err);

    return res.status(500).json({
        error: {
            code: "INTERNAL_SERVER_ERROR",
            message: "An unexpected server error occurred."
        }
    });
}
