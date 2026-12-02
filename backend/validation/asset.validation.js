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



const optionalText = (maxLength) =>
    z.string().trim().min(1).max(maxLength).optional();

export const createAssetBodySchema = z.strictObject({
    assetCode: z.string()
        .trim()
        .min(3)
        .max(50)
        .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/),

    name: z.string()
        .trim()
        .min(2)
        .max(120),

    description: optionalText(1000),

    categoryId: z.uuid(),
    locationId: z.uuid(),

    operationalStatus: z.enum([
        "OPERATIONAL",
        "UNAVAILABLE",
        "UNDER_MAINTENANCE",
        "RETIRED"
    ]),

    manufacturer: optionalText(120),
    model: optionalText(120),
    serialNumber: optionalText(120)
});

export const assetIdParamsSchema = z.strictObject({ assetId: z.uuid() });


// Asset metadata changes deliberately exclude status, tenant, QR, images and timestamps.
// Operational status changes are validated by their own dedicated route.
export const updateAssetBodySchema = z.strictObject({
    assetCode: z.string().trim().min(3).max(50)
        .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/).optional(),
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().min(1).max(1000).nullable().optional(),
    categoryId: z.uuid().optional(),
    locationId: z.uuid().optional(),
    manufacturer: z.string().trim().min(1).max(120).nullable().optional(),
    model: z.string().trim().min(1).max(120).nullable().optional(),
    serialNumber: z.string().trim().min(1).max(120).nullable().optional()
}).refine(data => Object.keys(data).length > 0, {
    message: "At least one asset field must be supplied."
});

export const updateAssetStatusBodySchema = z.strictObject({
    operationalStatus: z.enum([
        "OPERATIONAL", "UNAVAILABLE", "UNDER_MAINTENANCE", "RETIRED"
    ])
});

// UUID is the existing Prisma-generated QR lookup identifier, not a bearer credential.
export const publicQrParamsSchema = z.strictObject({ qrToken: z.uuid() });
