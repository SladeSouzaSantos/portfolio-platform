import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { request } from "node:https";
import { join } from "node:path";

const [origin, certDir] = process.argv.slice(2);
const url = new URL(origin);
assert.equal(url.protocol, "https:");
assert.equal(url.hostname, "127.0.0.1");
assert.match(url.port, /^\d{4,5}$/);
assert.ok(!["8084", "8444"].includes(url.port), "Use only the disposable Knowledge listener");
assert.equal(process.env.NODE_TLS_REJECT_UNAUTHORIZED === "0", false);

const file = name => readFileSync(join(certDir, name));
const ca = file("ca.crt");
const identities = Object.fromEntries(["mcp", "ai", "unmapped"].map(name => [name, {
  cert: file(`${name}.crt`), key: file(`${name}.key`),
}]));
const approval = process.env.STUDIO_TEST_ADMIN_PASSWORD;
assert.ok(approval, "Test administrator password required");
const admin = { Authorization: `Basic ${Buffer.from(`admin:${approval}`).toString("base64")}` };

function get(path, { identity, method = "GET", headers = {}, trusted = true, servername } = {}) {
  return new Promise((resolve, reject) => {
    const call = request(new URL(path, url), {
      method, headers, ...(trusted ? { ca } : { ca: [] }), ...identities[identity], servername,
    }, response => {
      const chunks = [];
      response.on("data", chunk => chunks.push(chunk));
      response.on("error", reject);
      response.on("end", () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks) }));
    });
    call.setTimeout(8000, () => call.destroy(new Error("TEST request timed out")));
    call.on("error", reject);
    call.end();
  });
}

const publicPath = "/api/v1/public/projects";
const catalog = "/api/v1/catalog/projects?page=0&size=1";
const snapshot = "/api/v1/knowledge/documents/snapshot";
const administration = "/api/v1/admin/projects";
const positive = await get(`${publicPath}?page=0&size=100`);
assert.equal(positive.status, 200);
assert.equal(positive.headers["cache-control"], "no-store");
const page = JSON.parse(positive.body);
assert.equal(page.total, 28);
assert.equal(page.items.length, 28);
assert.ok(page.items.every(item => Object.keys(item).sort().join(",") === "id,name"));
assert.ok(page.items.some(item => item.id === "studio-test-02"), "Published fixture with private source is visible");
assert.ok(page.items.every(item => !["studio-test-01", "studio-test-03"].includes(item.id)));

for (const [pageNumber, expected] of [[0, 5], [5, 3], [6, 0]]) {
  const result = await get(`${publicPath}?page=${pageNumber}&size=5`);
  assert.equal(result.status, 200);
  const parsed = JSON.parse(result.body);
  assert.equal(parsed.page, pageNumber);
  assert.equal(parsed.total, 28);
  assert.equal(parsed.items.length, expected);
}

const mcpCatalog = await get(catalog, { identity: "mcp" });
assert.equal(mcpCatalog.status, 200);
assert.equal(JSON.parse(mcpCatalog.body).total, 30);
const aiSnapshot = await get(snapshot, { identity: "ai" });
assert.equal(aiSnapshot.status, 200);
const document = JSON.parse(aiSnapshot.body);
assert.equal(document.schemaVersion, 1);
assert.ok(document.total > 0 && document.documents.length === document.total && /^[a-f0-9]{64}$/.test(document.snapshotHash));
assert.equal((await get(administration, { headers: admin })).status, 200);

const prohibited = [
  [catalog, {}], [snapshot, {}], [administration, {}],
  [snapshot, { identity: "mcp" }], [catalog, { identity: "ai" }],
  [administration, { identity: "mcp" }], [administration, { identity: "ai" }],
  [catalog, { identity: "unmapped" }], [snapshot, { identity: "unmapped" }],
  [catalog, { headers: admin }], [snapshot, { headers: admin }],
  [publicPath, { method: "HEAD" }], [publicPath, { method: "POST" }],
  [catalog, { method: "POST", identity: "mcp" }], [snapshot, { method: "POST", identity: "ai" }],
  ["/q/health", { identity: "mcp" }],
];
for (const [path, options] of prohibited) {
  const denied = await get(path, options);
  assert.ok([401, 403].includes(denied.status), `${options.method || "GET"} ${path}: ${denied.status}`);
}

await assert.rejects(get(publicPath, { trusted: false }), error => [
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "UNABLE_TO_GET_ISSUER_CERT_LOCALLY", "SELF_SIGNED_CERT_IN_CHAIN",
].includes(error.code));
await assert.rejects(get(publicPath, { servername: "localhost" }), { code: "ERR_TLS_CERT_ALTNAME_INVALID" });
console.log(JSON.stringify({ public: page.total, catalog: 30, snapshotSchema: 1, admin: 200,
  denied: prohibited.length, untrustedTlsRejected: true, wrongHostnameRejected: true }));
