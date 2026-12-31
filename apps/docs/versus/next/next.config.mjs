import { withMicroImage } from "@micro-image/next/plugin";

const variant = process.env.VARIANT;
const config = {
  basePath: `/versus-live/${variant}`,
  distDir: `.next-${variant}`,
  ...(variant === "next-image-avif" && { images: { formats: ["image/avif", "image/webp"] } }),
};
export default variant === "micro-image-next"
  ? withMicroImage(config, { origin: "http://127.0.0.1:7100" })
  : config;
