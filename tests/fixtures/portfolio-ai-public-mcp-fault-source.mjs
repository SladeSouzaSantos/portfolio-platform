import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:https";
import { resolve } from "node:path";

const tls = resolve(process.env.PUBLIC_PROJECT_TEST_TLS);
const port = Number(process.env.PUBLIC_PROJECT_TEST_KNOWLEDGE_PORT);
assert.ok(Number.isInteger(port) && port >= 1024 && port < 65536 && port !== 8084);
const server = createServer({
  cert: readFileSync(resolve(tls, "knowledge.crt")),
  key: readFileSync(resolve(tls, "knowledge.key")),
}, (req, res) => {
  if (req.method !== "GET") return res.writeHead(405).end();
  res.setHeader("Content-Type", "application/json");
  if (req.url === "/api/v2/public/projects/fault-bad") {
    console.log("fault-bad");
    return res.end(JSON.stringify({ id: "different", name: "PRIVATE-CANARY", summary: null, technologies: [] }));
  }
  if (req.url === "/api/v2/public/projects/fault-unavailable") {
    console.log("fault-unavailable");
    return res.writeHead(503).end(JSON.stringify({ error: "PRIVATE-CANARY" }));
  }
  if (req.url === "/api/v2/public/projects/fault-slow") {
    console.log("fault-slow");
    return;
  }
  return res.writeHead(404).end(JSON.stringify({ code: "RESOURCE_NOT_FOUND" }));
});
server.listen(port, "127.0.0.1", () => console.log("Synthetic fault source ready"));
process.on("SIGINT", () => {
  server.close();
  server.closeAllConnections();
});
