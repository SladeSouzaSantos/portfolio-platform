import assert from "node:assert/strict";

const [origin] = process.argv.slice(2);
assert.match(origin, /^https:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.ok(!/:(8081|8083|8084|8444)$/.test(origin), "Use the disposable HTTPS listener");
assert.notEqual(process.env.NODE_TLS_REJECT_UNAUTHORIZED, "0");
const prefix = "/api/v2/public/projects";
const request = (path, method = "GET") => fetch(origin + path, { method, signal: AbortSignal.timeout(8000), redirect: "error" });
async function read(path) {
  const response = await request(path);
  assert.equal(response.status, 200, path);
  assert.equal(response.headers.get("cache-control"), "no-store");
  return response.json();
}

const v1 = await read("/api/v1/public/projects?size=100");
assert.equal(v1.total, 6);
assert.deepEqual(Object.keys(v1.items[0]).sort(), ["id", "name"]);
const first = await read(prefix + "?size=2");
assert.equal(first.total, 6);
assert.equal(first.catalogTotal, 6);
assert.equal(first.items.length, 2);
assert.equal(first.items[0].id, "studio-test-02");
assert.deepEqual(first.technologyOptions, ["Java", "PostgreSQL", "TypeScript"]);
const next = await read(prefix + "?size=2&page=1&order=nameDesc");
assert.deepEqual(next.items.map(item => item.id), ["studio-test-06", "studio-test-05"]);
const partial = await read(prefix + "?q=integracao&technology=Java&size=1&page=1");
assert.equal(partial.total, 2);
assert.equal(partial.catalogTotal, 6);
assert.equal(partial.items[0].id, "studio-test-04");
const narrow = await read(prefix + "?q=integracao&technology=Java&nature=study");
assert.equal(narrow.total, 1);
assert.equal(narrow.items[0].id, "studio-test-02");
assert.equal((await read(prefix + "?quality=incomplete")).total, 3);
for (const term of ["WITHHELD", "%25_"]) assert.equal((await read(prefix + "?q=" + term)).total, 0);

const detail = await read(prefix + "/studio-test-02");
assert.equal(detail.technicalSummary, "Detalhe técnico sintético");
assert.equal(detail.repositoryUrl, null);
assert.equal(detail.demoUrl, "https://demo.example.org/project");
assert.equal((await read(prefix + "/studio-test-04")).repositoryUrl, "https://example.invalid/private");
assert.equal((await read(prefix + "/studio-test-08")).summary, null);
const unavailable = await request(prefix + "/studio-test-01");
const missing = await request(prefix + "/does-not-exist");
for (const response of [unavailable, missing]) {
  assert.equal(response.status, 404);
  assert.equal(response.headers.get("cache-control"), "no-store");
}
assert.equal((await unavailable.json()).code, (await missing.json()).code);
for (const method of ["HEAD", "POST"]) assert.ok([401, 403, 405].includes((await request(prefix, method)).status));
assert.ok([401, 403].includes((await request("/api/v1/admin/projects")).status));
assert.equal((await request(prefix + "?order=anything")).status, 400);
console.log("HTTPS, v1, approved fields, private code, pagination, search, filters and negative controls passed.");
