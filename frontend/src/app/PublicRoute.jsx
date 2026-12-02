import { lazy } from "react";
import { isDemo } from "./config.js";

// Preserve the original demo; live scans use the public PostgreSQL API.
const PublicAsset = lazy(() =>
  isDemo
    ? import("../pages/AccountPages.jsx").then(m => ({ default: m.PublicAsset }))
    : import("../pages/LivePublicAsset.jsx").then(m => ({ default: m.LivePublicAsset })),
);
export default PublicAsset;
