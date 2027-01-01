// Temporary: the cache rule's settings applied from a Worker on the test address only.
const worker = {
  fetch: (request) =>
    fetch(request, {
      cf: {
        cacheEverything: true,
        vary: {
          default: { action: "bypass" },
          headers: { accept: { action: "normalize", media_types: ["image/avif", "image/webp"] } },
        },
      },
    }),
};

export default worker;
