export function validateBody(schema) {

    return (req, res, next) => {

        const result = schema.safeParse(req.body);

        // console.log("Request body:", req.body);
        // console.log("Validation result:", result);

        if (!result.success) {
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Request validation failed.",
                    details: result.error.issues.map((issue) => ({
                        field: issue.path.join(".") || "body",
                        message: issue.message
                    }))
                }
            });
        }

        req.body = result.data;

        next();




    }
}