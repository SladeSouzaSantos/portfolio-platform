import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { request } from "node:https";

const [java, caFile, bff, phase = "published"] = process.argv.slice(2);
assert.match(java ?? "", /^https:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.match(bff ?? "", /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.ok(["published", "withdrawn", "empty"].includes(phase));
const ca = readFileSync(caFile);
const bffPath = "/api/knowledge/public/";
const javaPath = "/api/v1/public/";

function javaRead(path, method = "GET") {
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

async function read(call, path) {
  const result = await call(path);
  assert.equal(result.status, 200, path);
  assert.match(result.cache, /no-store/u);
  return JSON.parse(result.body);
}

const summary = await read(javaRead, javaPath + "summary");
const result = await read(bffRead, bffPath + "summary");
assert.deepEqual(result, summary);
const [projects, experiences, education, courses, competencies, sources, documents] = await Promise.all(
  ["projects", "experiences", "education", "courses", "competencies", "sources", "documents"].map(area =>
    read(javaRead, javaPath + area + "?size=100")),
);
const courseDetails = await Promise.all(courses.items.map(item => read(javaRead, javaPath + "courses/" + item.id)));
const competencyDetails = await Promise.all(competencies.items.map(item => read(javaRead, javaPath + "competencies/" + item.id)));
assert.deepEqual(summary, {
  projects: projects.total, experiences: experiences.total, education: education.total, courses: courses.total,
  completedCourses: courses.items.filter(item => item.status === "completed").length,
  coursesWithCertificate: courseDetails.filter(item => item.details.certificateTitle !== null).length,
  tracks: new Set(courses.items.flatMap(item => item.tracks)).size,
  skills: competencies.items.filter(item => item.kind === "skill").length,
  technologies: competencies.items.filter(item => item.kind === "technology").length,
  competencyRelations: competencyDetails.reduce((total, detail) => total + detail.details.relations.length, 0),
  sources: sources.total, documents: documents.total,
});
const listRoutes = ["projects/v2", "career/experiences", "career/education", "learning/courses", "learning/competencies", "sources", "documents"];
const bffLists = await Promise.all(listRoutes.map(route => read(bffRead, bffPath + route + "?size=2")));
assert.deepEqual(bffLists.map(page => page.total), [
  summary.projects, summary.experiences, summary.education, summary.courses, summary.skills + summary.technologies,
  summary.sources, summary.documents,
]);

if (phase === "empty") assert.ok(Object.values(summary).every(total => total === 0));
if (phase === "published") {
  assert.deepEqual([summary.projects, summary.experiences, summary.education, summary.courses, summary.skills + summary.technologies, summary.sources, summary.documents],
    [6, 6, 6, 6, 6, 6, 6]);
  assert.equal(summary.coursesWithCertificate, 1);
}
if (phase === "withdrawn") {
  assert.deepEqual([summary.projects, summary.courses, summary.coursesWithCertificate, summary.sources, summary.documents], [5, 5, 0, 3, 6]);
}
for (const [call, path] of [[javaRead, javaPath], [bffRead, bffPath]]) {
  for (const method of ["HEAD", "POST"]) assert.ok([401, 403, 405].includes((await call(path + "summary", method)).status));
}
assert.equal((await bffRead(bffPath + "summary?include=private")).status, 400);
for (const path of ["/api/v1/catalog/summary", "/api/v1/knowledge/documents/snapshot", "/api/v1/admin/projects"]) {
  assert.ok([401, 403].includes((await javaRead(path)).status));
}
console.log(JSON.stringify({ phase, ...summary, originalListsMatched: true }));
