import { lazy } from "react";
const PublicAsset = lazy(() =>
  import("../pages/AccountPages.jsx").then((m) => ({ default: m.PublicAsset })),
);
export default PublicAsset;
