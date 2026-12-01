export function validateParams(schema) {
    return (req, res, next) => {
        const result = schema.safeParse(req.params);
        if (!result.success) {
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Request validation failed.",
                    details: result.error.issues.map(issue => ({
                        field: "params." + issue.path.join("."),
                        message: issue.message
                    }))
                }
            });
        }
        res.locals.validatedParams = result.data;
        next();
    };
}
