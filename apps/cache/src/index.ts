import "dotenv/config";
import { restrictDecoders } from "./decoders";
import { assertLibvipsOverride } from "./libvips-override";
import { createLogStream } from "./log-stream";
import { buildServer } from "./server";
import { allowedOnNetwork } from "./upstream-guard";

assertLibvipsOverride(process.env.LIBVIPS_PATH);
restrictDecoders();

const onNetwork = "RENDER" in process.env;

const fastify = buildServer({
  logger: { stream: createLogStream() },
  allowedOrigins: onNetwork
    ? allowedOnNetwork(process.env.ALLOWED_IMAGE_ORIGINS, process.env.TRUSTED_ORIGINS)
    : undefined,
});

const host = onNetwork ? `0.0.0.0` : `localhost`;
const port = Number(process.env.PORT) || 4000;

// Finish the open requests and the disk writes, then exit through the path that
// writes the last log lines. A second signal ends the process at once.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.once(signal, () => {
    void fastify.close().finally(() => process.exit(0));
  });
}

fastify.listen({ host, port }, (err, address) => {
  if (err) throw err;
  console.log(`Server is now listening on ${address}`);
});
