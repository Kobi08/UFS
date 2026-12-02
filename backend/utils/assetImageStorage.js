import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ApiError } from "./apiError.js";

export const MAX_ASSET_IMAGE_BYTES = 3 * 1024 * 1024;
const folder = fileURLToPath(new URL("../uploads/asset-images/", import.meta.url));
const extensions = Object.freeze({
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
});
const safeFileName = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

export function verifyAssetImage(data, contentType) {
    const mimeType = (contentType || "").split(";")[0].trim().toLowerCase();
    if (!Object.hasOwn(extensions, mimeType)) {
        throw new ApiError(415, "INVALID_IMAGE_TYPE", "Use a JPEG, PNG or WebP image.");
    }
    if (!Buffer.isBuffer(data) || data.length === 0) {
        throw new ApiError(400, "INVALID_IMAGE_DATA", "Upload a nonempty image file.");
    }
    if (data.length > MAX_ASSET_IMAGE_BYTES) {
        throw new ApiError(413, "IMAGE_TOO_LARGE", "Image must not exceed 3 MB.");
    }
    const isJpeg = mimeType === "image/jpeg" && data.length >= 4 &&
        data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
    const isPng = mimeType === "image/png" && data.length >= 8 &&
        data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const isWebp = mimeType === "image/webp" && data.length >= 12 &&
        data.toString("ascii", 0, 4) === "RIFF" &&
        data.toString("ascii", 8, 12) === "WEBP";
    if (!(isJpeg || isPng || isWebp)) {
        throw new ApiError(400, "INVALID_IMAGE_DATA",
            "Image bytes do not match the selected JPEG, PNG or WebP type.");
    }
    return mimeType;
}

function resolveImagePath(fileName) {
    if (!safeFileName.test(fileName || "")) {
        throw new ApiError(500, "INVALID_IMAGE_STORAGE", "Invalid stored image reference.");
    }
    return join(folder, fileName);
}

export async function saveAssetImage({ data, contentType }) {
    const mimeType = verifyAssetImage(data, contentType);
    const fileName = randomUUID() + "." + extensions[mimeType];
    await mkdir(folder, { recursive: true });
    await writeFile(resolveImagePath(fileName), data, { flag: "wx" });
    return { fileName, mimeType };
}

export async function loadAssetImage(fileName) {
    try {
        return await readFile(resolveImagePath(fileName));
    } catch (error) {
        if (error?.code === "ENOENT") {
            throw new ApiError(404, "ASSET_IMAGE_NOT_FOUND",
                "Image file is not available on this backend computer.");
        }
        throw error;
    }
}

export async function removeAssetImage(fileName) {
    if (!fileName) return;
    try {
        await unlink(resolveImagePath(fileName));
    } catch (error) {
        if (error?.code !== "ENOENT") throw error;
    }
}
