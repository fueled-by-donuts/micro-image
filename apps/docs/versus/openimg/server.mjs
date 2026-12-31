/** openimg's own request handler, behind Node's http server, with its default settings. */
import { createServer } from "node:http";
import { Readable } from "node:stream";
import { getImgResponse } from "openimg/node";

createServer(async (request, response) => {
  const answer = await getImgResponse(new Request(`http://127.0.0.1:7105${request.url}`), {
    allowlistedOrigins: ["http://127.0.0.1:7100"],
  });
  response.writeHead(answer.status, Object.fromEntries(answer.headers));
  if (answer.body) Readable.fromWeb(answer.body).pipe(response);
  else response.end();
}).listen(7105, "127.0.0.1");
