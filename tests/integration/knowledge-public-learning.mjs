import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { request } from "node:https";

const [origin, caFile, phase] = process.argv.slice(2);
assert.match(origin ?? "", /^https:\/\/127\.0\.0\.1:[1-9]\d{4}$/);
assert.ok(phase === undefined || phase === "withdrawn");
const ca = readFileSync(caFile);
const course = "/api/v1/public/courses";
const competency = "/api/v1/public/competencies";

function get(path, method = "GET") {
  return new Promise((resolve, reject) => {
    const call = request(origin + path, { ca, method }, response => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", chunk => body += chunk);
      response.on("end", () => resolve({ status: response.statusCode, headers: response.headers, body }));
      response.on("error", reject);
    });
    call.setTimeout(8000, () => call.destroy(new Error("TEST HTTPS timeout")));
    call.on("error", reject);
    call.end();
  });
}
async function read(path, status = 200) {
  const result = await get(path);
  assert.equal(result.status, status, path);
  assert.match(result.headers["cache-control"], /no-store/, path);
  assert.doesNotMatch(result.body, /SECRET_|INTERNAL_|UNLINKED_TRACK|https:\/\/localhost|example.org\/private/iu, path);
  return JSON.parse(result.body);
}

if (phase === "withdrawn") {
  await read(course + "/course-test-1", 404);
  await read(competency + "/technology-learning-tech", 404);
  for (const path of [course, competency]) {
    const page = await read(path + "?page=1&size=5");
    assert.deepEqual([page.total,page.catalogTotal,page.items.length],[5,5,0],path);
  }
  const after = await read(competency + "/skill-learning-skill-1");
  assert.deepEqual(after.details.relations.map(({type,id,basis})=>[type,id,basis]),[["education","edu-test-2","study"]]);
  console.log(JSON.stringify({ withdrawn:2,totals:5,courseRelationshipRemoved:true }));
} else {
  for (const path of [course, competency]) {
    const page = await read(path + "?size=5");
    assert.deepEqual([page.total,page.catalogTotal,page.items.length],[6,6,5],path);
    assert.equal((await read(path + "?size=5&page=1")).items.length,1,path);
    assert.notEqual(page.items[0].id,(await read(path + "?order=nameDesc")).items[0].id,path);
    assert.equal((await read(path + "?q=%25_")).total,0);
    for (const method of ["HEAD","POST"]) assert.ok([401,403,405].includes((await get(path,method)).status));
  }

  const withTrack = await read(course + "?q=ANALISE&filter=completed&tag=Trilha%20de%20integra%C3%A7%C3%A3o");
  assert.deepEqual([withTrack.total,withTrack.catalogTotal,withTrack.items[0].id],[1,6,"course-test-1"]);
  assert.deepEqual(Object.keys(withTrack.items[0]).sort(),["hours","id","name","provider","status","tracks"]);
  const courseDetail = await read(course + "/course-test-1");
  assert.deepEqual(courseDetail.entry.tracks,["Trilha de integração"]);
  assert.equal(courseDetail.entry.hours,11);
  assert.deepEqual(courseDetail.details,{
    completedOn:"2024-05-06",certificateTitle:"Certificação sintética aprovada",
    evidenceLabel:"Comprovante aprovado",evidenceUrl:"https://public.example.org/cert",
  });
  const ongoing = await read(course + "/course-test-2");
  assert.equal(ongoing.entry.status,"in_progress");
  assert.equal(ongoing.details.certificateTitle,null);
  assert.equal(ongoing.details.completedOn,null);
  for (const suffix of ["3","5"]) {
    const detail = await read(course + "/course-test-" + suffix);
    assert.equal(detail.details.evidenceUrl,null);
    assert.equal(detail.details.certificateTitle,null);
  }
  for (const suffix of ["7","8"]) await read(course + "/course-test-" + suffix,404);

  const practical = await read(competency + "?filter=technology&tag=practice");
  assert.deepEqual([practical.total,practical.catalogTotal,practical.items[0].id],[1,6,"technology-learning-tech"]);
  const technology = await read(competency + "/technology-learning-tech");
  assert.equal(technology.entry.category,"framework");
  assert.deepEqual(technology.entry.contexts,["declared","practice"]);
  assert.deepEqual(technology.details.relations.map(({type,id,basis})=>[type,id,basis]),[
    ["experiences","exp-test-1","declared"],["projects","studio-test-02","practice"],
  ]);
  const associated = await read(competency + "/skill-learning-skill-1");
  assert.deepEqual(associated.details.relations.map(({type,id,basis})=>[type,id,basis]),[
    ["courses","course-test-1","study"],["education","edu-test-2","study"],
  ]);
  assert.equal(associated.entry.category,null);
  await read(competency + "/skill-learning-skill-7",404);
  await read(competency + "/technology-learning-tech-2",404);
  for (const path of ["/api/v1/catalog/courses","/api/v1/knowledge/documents/snapshot","/api/v1/admin/courses"]) {
    assert.ok([401,403].includes((await get(path)).status),path);
  }
  for (const path of ["/api/v1/public/projects","/api/v2/public/projects","/api/v1/public/experiences","/api/v1/public/education"]) {
    assert.equal((await read(path)).total,6,path);
  }
  console.log(JSON.stringify({courses:6,competencies:6,approvedEvidence:true,verifiedContexts:true,restrictedPaths:3,regressions:4}));
}
