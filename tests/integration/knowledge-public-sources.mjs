import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { request } from "node:https";

const [java, caFile, bff, phase] = process.argv.slice(2);
assert.match(java ?? "", /^https:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.match(bff ?? "", /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.ok(!phase || phase === "withdrawn");
const ca = readFileSync(caFile);
const javaPath = "/api/v1/public/sources";
const bffPath = "/api/knowledge/public/sources";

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
  const response = await fetch(bff + path, { method, signal: AbortSignal.timeout(25000) });
  return { status: response.status, cache: response.headers.get("cache-control"), body: await response.text() };
}

for (const [call, path, firstPage, detailPath] of [
  [javaRead, javaPath, 0, id => `/${id}`],
  [bffRead, bffPath, 1, id => `?id=${id}`],
]) {
  async function read(suffix = "", status = 200) {
    const response = await call(path + suffix);
    assert.equal(response.status, status, path + suffix);
    assert.match(response.cache, /no-store/);
    assert.doesNotMatch(response.body, /PRIVATE_FIXTURE|do-not-publish|nonmatching/);
    return JSON.parse(response.body);
  }

  if (phase) {
    await read(detailPath("source-test-guide"), 404);
    const page = await read("?size=5");
    assert.deepEqual([page.total, page.catalogTotal, page.items.length], [5, 5, 5]);
    assert.equal(page.items.some(item => item.id === "source-test-guide"), false);
    assert.equal((await read(`?size=5&page=${firstPage + 1}`)).items.length, 0);
    continue;
  }

  const page = await read("?size=5");
  assert.deepEqual([page.total, page.catalogTotal, page.items.length], [6, 6, 5]);
  assert.deepEqual(page.classifications, ["declared", "documented", "reference"]);
  assert.deepEqual(page.owners, ["courses", "experiences", "projects"]);
  assert.deepEqual(Object.keys(page.items[0]).sort(), ["classification", "id", "originType", "ownerType", "summary", "title"]);
  assert.equal((await read(`?size=5&page=${firstPage + 1}`)).items.length, 1);
  assert.notEqual(page.items[0].id, (await read("?order=nameDesc")).items[0].id);
  const filtered = await read("?q=GUIA%20TECNICO&tag=projects&filter=reference");
  assert.deepEqual([filtered.total, filtered.catalogTotal, filtered.items[0].id], [1, 6, "source-test-guide"]);
  assert.equal((await read("?q=sem%20resultados")).total, 0);
  assert.equal((await read("?filter=documented&tag=experiences")).total, 0);
  await read("?filter=unknown", 400);
  const declaration = await read(detailPath("source-test-declaration"));
  assert.equal(declaration.entry.classification, "declared");
  assert.equal(declaration.url, null);
  const documented = await read(detailPath("source-test-course"));
  assert.equal(documented.entry.classification, "documented");
  assert.equal(documented.url, "https://public.example.org/cert");
  assert.equal((await read(detailPath("source-test-config"))).url, null);
  const guide = await read(detailPath("source-test-guide"));
  assert.equal(guide.url, "https://public.example.org/guide");
  assert.deepEqual(Object.keys(guide).sort(), ["entry", "relations", "url"]);
  assert.deepEqual(guide.relations.map(({ type, id }) => [type, id]), [
    ["competencies", "technology-learning-tech"], ["projects", "studio-test-02"],
  ]);
  for (const id of ["private", "file", "query", "withheld", "hidden", "course-withheld"]) {
    await read(detailPath("source-test-" + id), 404);
  }
  for (const method of ["HEAD", "POST"]) assert.ok([401, 403, 405].includes((await call(path, method)).status));
}

if (!phase) {
  for (const path of ["/api/v1/catalog/projects", "/api/v1/knowledge/documents/snapshot", "/api/v1/admin/projects"]) {
    assert.ok([401, 403].includes((await javaRead(path)).status), path);
  }
}
console.log(JSON.stringify(phase ? { javaAndBff: "withdrawn", total: 5 } :
  { javaAndBff: "published", total: 6, deniedSources: 6, safeRelationTargets: 2 }));
