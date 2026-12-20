import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { request } from "node:https";
import { resolve } from "node:path";

const root = resolve("infra/identity/.local/i10-snapshot");
const tls = resolve(root, "tls-ready");
const origin = "https://127.0.0.1:19554";
const publicPath = "/api/v1/public-rag/snapshot";
const internalPath = "/api/v1/knowledge/documents/snapshot";
const ca = readFileSync(resolve(tls, "ca.crt"));
const container = readFileSync(resolve(root, "container.id"), "utf8").trim();
assert.match(container, /^[a-f0-9]{64}$/);
const docker = args => execFileSync("docker", ["--context", "desktop-linux", ...args], {
  encoding: "utf8", windowsHide: true, timeout: 20_000,
});
const [db] = JSON.parse(docker(["inspect", container]));
assert.equal(db.Name, "/i10-snapshot-pg");
assert.equal(db.Config.Labels["io.portfolio.trial"], "i10-snapshot");
assert.ok(db.Mounts.every(item => item.Type !== "volume"));

function query(peer, path, method = "GET", headers = {}) {
  assert.ok([publicPath, internalPath].includes(path));
  const credential = peer ? {
    cert: readFileSync(resolve(tls, peer + ".crt")),
    key: readFileSync(resolve(tls, peer + ".key")),
  } : {};
  return new Promise((done, fail) => {
    const req = request(origin + path, { method, ca, ...credential, rejectUnauthorized: true, timeout: 5000,
      agent: false, headers: { Accept: "application/json", ...headers } }, res => {
      const chunks = [];
      res.on("data", chunk => chunks.push(chunk));
      res.on("error", fail);
      res.on("end", () => done({
        status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString("utf8"),
      }));
    });
    req.on("timeout", () => req.destroy(new Error("Test deadline")));
    req.on("error", fail);
    req.end();
  });
}

const pub = (method, headers) => query("snapshot-public-test", publicPath, method, headers);

function mutate(sql) {
  return docker(["exec", container, "psql", "-Xqt", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "studio_catalog", "-c", sql]);
}

async function current() {
  const res = await pub();
  assert.equal(res.status, 200);
  assert.equal(res.headers["cache-control"], "no-store");
  assert.match(res.headers.etag, /^"public-project-v1-[a-f0-9]{64}"$/);
  assert.doesNotMatch(res.body, /WITHHELD|example\.invalid|demo\.example\.org|Detalhe técnico|source_path|source_document|content_base64|privateMarker/);
  const snapshot = JSON.parse(res.body);
  assert.equal(snapshot.total, snapshot.documents.length);
  return { ...res, snapshot };
}

async function rejectObsolete(etag) {
  const conditional = await pub("GET", { "If-Match": etag });
  assert.equal(conditional.status, 412);
  const problem = JSON.parse(conditional.body);
  assert.equal(problem.status, 412);
  assert.equal(problem.code, "REQUEST_REJECTED");
  assert.ok(!("documents" in problem));
  assert.ok(!("snapshotHash" in problem));
  assert.equal(conditional.headers["cache-control"], "no-store");
  assert.equal((await pub("HEAD", { "If-Match": etag })).status, 412);
}

await assert.rejects(query(undefined, publicPath));
for (const peer of ["snapshot-internal-test", "snapshot-catalog-test", "observer"]) {
  assert.equal((await query(peer, publicPath)).status, 403);
}
assert.equal((await query("snapshot-public-test", internalPath, "GET", { "X-Role": "knowledge-snapshot" })).status, 403);
assert.equal((await query("snapshot-internal-test", internalPath)).status, 200);
assert.ok([403, 405].includes((await pub("POST")).status));
console.log("PASS mTLS, papéis distintos, método e snapshot interno de controle");

const first = await current();
assert.equal(first.snapshot.total, 6);
assert.equal(first.body, (await current()).body);
assert.ok(first.snapshot.documents.some(d => d.projectId === "studio-test-02"));
assert.ok(first.snapshot.documents.every(d => d.projectId !== "studio-test-01" && d.projectId !== "studio-test-03"));
const head = await pub("HEAD", { "If-Match": first.headers.etag });
assert.equal(head.status, 200);
assert.equal(head.body, "");
assert.equal(head.headers.etag, first.headers.etag);
writeFileSync(resolve(root, "baseline.json"), first.body, { flag: "wx" });

mutate("BEGIN; UPDATE public.projects SET functional_summary='privateMarker' WHERE id='studio-test-02'; UPDATE public.project_public_details SET technical_summary='privateMarker' WHERE project_id='studio-test-02'; COMMIT;");
assert.equal((await current()).body, first.body);

mutate("UPDATE public.project_public_details SET summary='Resumo aprovado atualizado' WHERE project_id='studio-test-02';");
const revised = await current();
assert.ok(revised.snapshot.revision > first.snapshot.revision);
assert.equal(revised.snapshot.documents.find(d => d.projectId === "studio-test-02").summary, "Resumo aprovado atualizado");
await rejectObsolete(first.headers.etag);

mutate("BEGIN; UPDATE public.project_public_details SET summary='Resumo publicado na fixture', technologies=ARRAY['Java'] WHERE project_id='studio-test-03'; UPDATE public.projects SET portfolio_published=true WHERE id='studio-test-03'; COMMIT;");
const published = await current();
assert.equal(published.snapshot.total, 7);
assert.ok(published.snapshot.documents.some(d => d.projectId === "studio-test-03"));

mutate("BEGIN; UPDATE public.projects SET portfolio_published=false WHERE id='studio-test-02'; ROLLBACK;");
assert.equal((await current()).body, published.body);

mutate("UPDATE public.projects SET portfolio_published=false WHERE id='studio-test-02';");
const withdrawn = await current();
assert.equal(withdrawn.snapshot.total, 6);
assert.ok(withdrawn.snapshot.documents.every(d => d.projectId !== "studio-test-02"));
await rejectObsolete(published.headers.etag);

mutate("UPDATE public.projects SET portfolio_published=true WHERE id='studio-test-02';");
const restored = await current();
assert.deepEqual(restored.snapshot.documents, published.snapshot.documents);
assert.ok(restored.snapshot.revision > withdrawn.snapshot.revision);
assert.notEqual(restored.headers.etag, published.headers.etag);
await rejectObsolete(published.headers.etag);
console.log("PASS projeção, determinismo, edição, publicação, rollback, retirada e republicação sem revalidar o ETag antigo");

mutate("BEGIN; UPDATE public.projects SET portfolio_published=false; COMMIT;");
const empty = await current();
assert.equal(empty.snapshot.total, 0);
assert.deepEqual(empty.snapshot.documents, []);
await rejectObsolete(restored.headers.etag);
writeFileSync(resolve(root, "empty.json"), empty.body, { flag: "wx" });
mutate("UPDATE public.projects SET portfolio_published=true WHERE id <> 'studio-test-01';");
const final = await current();
assert.equal(final.snapshot.total, 7);
writeFileSync(resolve(root, "current.json"), final.body, { flag: "wx" });
console.log("PASS snapshot vazio válido e recuperação após nova publicação");
