import { z } from "zod";

const pageNumber = z
    .string()
    .regex(/^[1-9][0-9]*$/)
    .default("1")
    .transform(Number)
    .pipe(z.number().int().min(1).refine(Number.isSafeInteger));

const pageLimit = z
    .string()
    .regex(/^[1-9][0-9]*$/)
    .default("10")
    .transform(Number)
    .pipe(z.number().int().min(1).max(50));

export const assetListQuerySchema = z.strictObject({
    page: pageNumber,
    limit: pageLimit,

    search: z.string().trim().min(1).max(100).optional(),

    status: z.enum([
        "OPERATIONAL",
        "UNAVAILABLE",
        "UNDER_MAINTENANCE",
        "RETIRED"
    ]).optional(),

    categoryId: z.string().trim().min(1).max(100).optional(),
    locationId: z.string().trim().min(1).max(100).optional()
});
