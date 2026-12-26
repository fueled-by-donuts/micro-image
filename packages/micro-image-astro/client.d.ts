declare module "*?micro" {
  const image: import("./dist/markup.mjs").MicroImage;
  export default image;
}

declare module "virtual:micro-image/config" {
  const config: import("./dist/markup.mjs").ImageCacheConfig;
  export default config;
}
