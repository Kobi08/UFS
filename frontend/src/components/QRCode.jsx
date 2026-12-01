import { useMemo } from "react";
import qrcode from "qrcode-generator";
export default function QRCode({ value }) {
  const { size, path } = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(value);
    qr.make();
    const count = qr.getModuleCount();
    let path = "";
    for (let row = 0; row < count; row++)
      for (let col = 0; col < count; col++)
        if (qr.isDark(row, col)) path += `M${col + 4} ${row + 4}h1v1h-1z`;
    return { size: count + 8, path };
  }, [value]);
  return (
    <svg
      role="img"
      aria-label="QR code for this public asset URL"
      viewBox={`0 0 ${size} ${size}`}
      width="184"
      height="184"
      shapeRendering="crispEdges"
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#061526" />
    </svg>
  );
}
