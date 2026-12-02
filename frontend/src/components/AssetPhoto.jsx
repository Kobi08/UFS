import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext.js";
import { isDemo } from "../app/config.js";
import { fetchAssetImage } from "../services/assetsApi.js";

/** Reuses the existing premium artwork panel; a private image is loaded with Bearer auth. */
export default function AssetPhoto({ asset }) {
  const { request } = useAuth();
  const [imageUrl, setImageUrl] = useState(null);
  const id = asset.id;
  const mime = asset.imageMimeType;
  const revision = asset.imageUpdatedAt;
  useEffect(() => {
    if (isDemo || !mime) return undefined;
    const controller = new AbortController();
    let active = true;
    let objectUrl;
    fetchAssetImage(request, id, controller.signal)
      .then(blob => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setImageUrl(objectUrl);
      })
      .catch(error => {
        if (active && error?.name !== "AbortError") {
          setImageUrl(null);
        }
      });
    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [request, id, mime, revision]);
  if (isDemo || !mime || !imageUrl) return null;
  return (
    <img
      className="uc-resource-photo"
      src={imageUrl}
      alt={asset.name + " asset photo"}
      loading="lazy"
      decoding="async"
    />
  );
}
