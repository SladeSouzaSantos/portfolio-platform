import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { request } from "node:https";

const [target, caFile, phase] = process.argv.slice(2);
assert.match(target ?? "", /^https:\/\/127\.0\.0\.1:[1-9]\d{3,4}$/);
assert.notEqual(new URL(target).port, "8084", "Use o laboratório descartável.");
assert.ok(phase === undefined || phase === "withdrawn");
const ca = readFileSync(caFile);
const path = area => "/api/v1/public/" + area;

function get(address, method = "GET") {
  return new Promise((resolve, reject) => {
    const call = request(target + address, { ca, method }, response => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", chunk => body += chunk);
      response.on("error", reject);
      response.on("end", () => resolve({ status: response.statusCode, headers: response.headers, body }));
    });
    call.setTimeout(7000, () => call.destroy(new Error("TEST HTTPS timeout")));
    call.on("error", reject);
    call.end();
  });
}

async function success(address) {
  const response = await get(address);
  assert.equal(response.status, 200);
  assert.match(response.headers["cache-control"], /no-store/);
  assert.doesNotMatch(response.body, /SECRET_|INTERNAL_|Unlinked/);
  return JSON.parse(response.body);
}

async function missing(address) {
  const response = await get(address);
  assert.equal(response.status, 404);
  assert.match(response.headers["cache-control"], /no-store/);
}

const experience = path("experiences"), education = path("education");
if (phase === "withdrawn") {
  await missing(experience + "/exp-test-2");
  await missing(education + "/edu-test-2");
  for (const address of [experience, education]) {
    const list = await success(address + "?page=1&size=5");
    assert.deepEqual([list.total,list.catalogTotal,list.items.length],[5,5,0]);
  }
  assert.deepEqual((await success(experience + "/exp-test-1")).projects, []);
  assert.equal((await success("/api/v2/public/projects")).total, 5);
  console.log(JSON.stringify({ withdrawn: 2, publicRelationRemoved: true, projects: 5 }));
} else {
  for (const address of [experience, education]) {
    const list = await success(address + "?size=5&order=idAsc");
    assert.deepEqual([list.page,list.total,list.catalogTotal,list.items.length],[0,6,6,5]);
    assert.deepEqual(Object.keys(list.items[0]).sort(), [
      "areas","category","currentAsOf","endPeriod","expectedWindow","id","organization","startPeriod","status","tags","title",
    ].sort());
    assert.equal((await success(address + "?size=5&page=1")).items.length, 1);
    const descending = await success(address + "?order=nameDesc");
    assert.notEqual(descending.items[0].id, (await success(address)).items[0].id);
    for (const method of ["HEAD", "POST"]) assert.ok([401,403,405].includes((await get(address,method)).status));
    assert.equal((await get(address + "?size=0")).status, 400);
  }
  const search = await success(experience + "?q=ANALISE");
  assert.equal(search.total, 1);
  assert.equal(search.items[0].id, "exp-test-1");
  const literal = await success(experience + "?q=%25_");
  assert.equal(literal.total, 0);
  const filtered = await success(experience + "?filter=Pesquisa&tag=Java");
  assert.deepEqual([filtered.total,filtered.catalogTotal,filtered.items[0].id],[1,6,"exp-test-1"]);
  const detail = await success(experience + "/exp-test-1");
  assert.deepEqual(detail.projects,[{ id:"studio-test-02",name:"Projeto sintético 02" }]);
  assert.deepEqual(detail.descriptions,["Análise de integração sintética"]);
  assert.equal(detail.entry.currentAsOf,"2024-03-12");
  assert.equal(detail.entry.endPeriod,null);
  const course = await success(education + "/edu-test-2");
  assert.equal(course.entry.status,"in_progress");
  assert.equal(course.entry.expectedWindow,"2027");
  assert.equal(course.entry.endPeriod,null);
  assert.deepEqual(course.entry.tags,["Modelagem"]);
  assert.equal((await success(education + "?filter=pending_completion&tag=Modelagem")).total,1);
  assert.equal((await success(education + "/edu-test-1")).entry.endPeriod,"2024-04");
  for (const address of [experience + "/exp-test-7",experience + "/exp-test-8",education + "/edu-test-7",education + "/edu-test-8"]) await missing(address);
  for (const address of ["/api/v1/catalog/projects","/api/v1/knowledge/documents/snapshot","/api/v1/admin/projects"]) {
    assert.ok([401,403].includes((await get(address)).status));
  }
  assert.equal((await success("/api/v2/public/projects")).total,6);
  console.log(JSON.stringify({ experiences: 6, education: 6, restrictedPaths: 3, projects: 6, pagination: true, approvedFieldsOnly: true }));
}
