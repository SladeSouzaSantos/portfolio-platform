import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { request } from "node:https";

const [java, caFile, bff, phase] = process.argv.slice(2);
assert.match(java ?? "", /^https:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.match(bff ?? "", /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.ok(!phase || ["relation", "withdrawn", "empty"].includes(phase));
const ca = readFileSync(caFile);
const javaPath = "/api/v1/public/documents";
const bffPath = "/api/knowledge/public/documents";

async function javaRead(path, method = "GET") {
  return new Promise((resolve, reject) => {
    const call = request(java + path, { ca, method }, response => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", chunk => body += chunk);
      response.on("end", () => resolve({ status: response.statusCode, cache: response.headers["cache-control"], body }));
      response.on("error", reject);
    });
    call.setTimeout(8000, () => call.destroy(new Error("TEST HTTPS timeout")));
    call.on("error", reject);
    call.end();
  });
}

async function bffRead(path, method = "GET") {
  const response = await fetch(bff + path, { method, signal: AbortSignal.timeout(45000) });
  return { status: response.status, cache: response.headers.get("cache-control"), body: await response.text() };
}

for (const [call, path, firstPage, detailPath] of [
  [javaRead, javaPath, 0, id => "/" + id],
  [bffRead, bffPath, 1, id => "?id=" + id],
]) {
  async function read(suffix = "", status = 200) {
    const response = await call(path + suffix);
    assert.equal(response.status, status, path + suffix);
    assert.match(response.cache, /no-store/u);
    assert.doesNotMatch(response.body, /PRIVATE_FIXTURE|sourceDocumentId|contentBase64|sha256|sourcePath|chunks|embeddings/iu);
    return JSON.parse(response.body);
  }
  const page = await read("?size=5");
  if (phase === "withdrawn" || phase === "empty") {
    const expected = phase === "empty" ? 0 : 5;
    assert.deepEqual([page.total, page.catalogTotal, page.items.length], [expected, expected, expected]);
    await read(detailPath("document-test-guide"), 404);
    continue;
  }
  const detail = await read(detailPath("document-test-guide"));
  const targets = detail.relations.map(({ type, id }) => [type, id]);
  if (phase === "relation") {
    assert.deepEqual(targets, [["courses", "course-test-1"], ["education", "edu-test-2"], ["experiences", "exp-test-1"]]);
    continue;
  }
  assert.deepEqual([page.total, page.catalogTotal, page.items.length], [6, 6, 5]);
  assert.deepEqual(page.classifications, ["documentation", "reference"]);
  assert.deepEqual(Object.keys(page.items[0]).sort(), ["classification", "id", "title"]);
  assert.equal((await read("?size=5&page=" + (firstPage + 1))).items.length, 1);
  assert.notEqual(page.items[0].id, (await read("?order=nameDesc")).items[0].id);
  const filtered = await read("?q=GUIA%20TECNICO&filter=documentation");
  assert.deepEqual([filtered.total, filtered.catalogTotal, filtered.items[0].id], [1, 6, "document-test-guide"]);
  assert.equal((await read("?q=sem%20resultado")).total, 0);
  await read("?filter=snapshot", 400);
  assert.deepEqual(Object.keys(detail).sort(), ["entry", "relations", "summary"]);
  assert.equal(detail.summary, "Resumo autorizado sobre a navegação.");
  assert.deepEqual(targets, [["courses", "course-test-1"], ["education", "edu-test-2"], ["experiences", "exp-test-1"], ["projects", "studio-test-02"]]);
  assert.deepEqual((await read(detailPath("document-test-1"))).relations, []);
  for (const id of ["document-test-stale", "document-test-admin", "document-test-withheld", "document-origin-8", "studio-test"]) {
    await read(detailPath(id), 404);
  }
  for (const method of ["HEAD", "POST"]) assert.ok([401, 403, 405].includes((await call(path, method)).status));
}
if (!phase) {
  for (const path of ["/api/v1/catalog/projects", "/api/v1/knowledge/documents/snapshot", "/api/v1/admin/projects"]) {
    assert.ok([401, 403].includes((await javaRead(path)).status), path);
  }
}
console.log(JSON.stringify({ javaAndBff: phase ?? "published", contractVerified: true }));
