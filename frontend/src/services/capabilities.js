import { ApiError } from "./apiClient.js";
export const capabilities = Object.freeze({
  auth: true,
  assetList: "placeholder",
  assets: false,
  bookings: false,
  maintenance: false,
  management: false,
  publicAsset: false,
});
const unavailable = async () => {
  throw new ApiError(
    "This backend capability is not implemented on the verified main branch.",
    501,
    "NOT_IMPLEMENTED",
  );
};
// Deliberately no guessed URLs. Replace one capability at a time after contract verification.
export const pendingServices = {
  assets: { get: unavailable, create: unavailable, update: unavailable },
  bookings: {
    list: unavailable,
    get: unavailable,
    create: unavailable,
    transition: unavailable,
  },
  maintenance: {
    list: unavailable,
    get: unavailable,
    create: unavailable,
    transition: unavailable,
  },
  management: { list: unavailable, save: unavailable, archive: unavailable },
  publicAsset: { get: unavailable },
};
