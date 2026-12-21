import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../../", import.meta.url));
const walk = (directory: string): string[] => readdirSync(directory, { withFileTypes: true }).flatMap(item => item.isDirectory() ? walk(path.join(directory, item.name)) : [path.join(directory, item.name)]);

test("Marker original incluído no Next rejeita importação fora de react-server", () => {
  for (const entry of ["../../src/server/config/environment.ts", "../../src/server/knowledge/projects.ts", "../../src/server/knowledge/public-projects.ts"]) {
    const child = spawnSync(process.execPath, ["--import", new URL("./register-server-only.mjs", import.meta.url).href, "--input-type=module", "-e", `await import(${JSON.stringify(new URL(entry, import.meta.url).href)})`], { encoding: "utf8", cwd: root });
    assert.notEqual(child.status, 0);
    assert.match(child.stderr, /cannot be imported from a Client Component/);
  }
});

test("Somente as entradas server-side aprovadas importam a integração", () => {
  for (const file of walk(path.join(root, "src/server"))) assert.match(readFileSync(file, "utf8"), /^import "server-only";/);
  const route = "src/app/api/knowledge/public/projects/route.ts";
  const v2 = "src/app/api/knowledge/public/projects/v2/route.ts";
  const career = "src/app/api/knowledge/public/career/[area]/route.ts";
  const learning = "src/app/api/knowledge/public/learning/[area]/route.ts";
  const sources = "src/app/api/knowledge/public/sources/route.ts";
  const documents = "src/app/api/knowledge/public/documents/route.ts";
  const summary = "src/app/api/knowledge/public/summary/route.ts";
  const mcpCatalog = "src/app/api/mcp/catalog/route.ts";
  const routes = [career, documents, learning, route, v2, sources, summary, mcpCatalog, "src/app/api/portfolio-ai/chat/route.ts"];
  const approved = new Set([...routes, "src/app/portfolio-knowledge-service/page.tsx", "src/app/portfolio-ai/page.tsx"]);
  const relative = (file: string) => path.relative(root, file).replaceAll("\\", "/");
  for (const directory of ["src/app", "src/components", "src/lib", "src/data"]) for (const file of walk(path.join(root, directory)).filter(file => /\.[cm]?[jt]sx?$/.test(file))) {
    const source = readFileSync(file, "utf8");
    if (approved.has(relative(file))) assert.doesNotMatch(source, /^['"]use client['"]/m);
    else assert.doesNotMatch(source, /(?:@\/server\/|(?:\.\.\/)+server\/)/, file);
  }
  assert.deepEqual(walk(path.join(root, "src/app")).map(relative).filter(file => /\/route\.[jt]s$/.test(file)).sort(), routes.sort());
});

test("Referências fixadas e dependências da baseline permanecem inalteradas", () => {
  const refs = JSON.parse(readFileSync(path.join(root, "docs/integration/references.json"), "utf8"));
  assert.deepEqual(refs.repositories.map((repo: { repository: string; referenceBranch: string; commit: string }) => [repo.repository, repo.referenceBranch, repo.commit]), [
    ["portfolio-platform", "dev", "664a69e857e1c4f28d01cb6bd538b7520ea94c70"],
    ["portfolio-knowledge-service", "pos-ia", "27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1"],
    ["mcp-portfolio-server", "pos-ia", "3ded6b0c47ce73e4b146046f135e1c695b75728d"],
    ["portfolio-ai", "pos-ia", "b2bb933eb5faaeabddd8d605744aed8a58c30a64"],
  ]);
  assert.deepEqual(refs.contractRevisions, [{
    repository: "portfolio-knowledge-service",
    referenceBranch: "pos-ia",
    commit: "d57bec0d1f6c067de8b440b090c3bb4b4e8aed14",
    tree: "2de27c299c8a9f722e6c6ef94c85f0cacf59effe",
    method: "GET",
    path: "/api/v1/public/projects",
  }]);
  const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  assert.deepEqual(pkg.dependencies, { "@gsap/react": "^2.1.2", gsap: "^3.15.1", next: "16.5.1", react: "19.3.1", "react-dom": "19.3.1" });
});
