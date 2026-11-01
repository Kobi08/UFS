
export function validateQuery(schema) {

    return (req, res, next) => {

        const result = schema.safeParse(req.query);

        if (!result.success) {
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Request validation failed.",
                    details: result.error.issues.map((issue) => ({
                        field: `query.${issue.path.join(".")}`,
                        message: issue.message
                    }))
                }
            });
        }

        // Store validated query separately.
        res.locals.validatedQuery = result.data;

        next();
    };
}
