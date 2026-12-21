import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

// Executar após o build. Não imprimir trechos, valores de ambiente ou conteúdo de páginas.
const app = ".next/server/app";
const counts = { js: 0, html: 0, rsc: 0 };
const internal = /(?:127\.0\.0\.1|localhost|\[::1\]):(?:808[134]|908[134]|1972[3-9])\b|KNOWLEDGE_SERVICE_BASE_URL|MCP_SERVER_URL|PORTFOLIO_AI_BASE_URL|BFF_(?:ENV|HTTP_|INTEGRATION_|PUBLIC_CHAT_TEST_|KNOWLEDGE_PUBLIC_(?:PROJECTS|PROJECT_DETAILS|CAREER|LEARNING|SOURCES|DOCUMENTS|DASHBOARD)_DEV_ENABLED|[A-Z]+_TIMEOUT_MS)|\/api\/v[12]\/public(?:-chat|\/(?:projects|experiences|education|courses|competencies|sources|documents|summary))|bff-private-canary/iu;

function scan(directory, extensions) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      scan(file, extensions);
      continue;
    }
    const extension = path.extname(file).slice(1);
    if (!extensions.includes(extension)) continue;
    const content = readFileSync(file, "utf8");
    assert.ok(!internal.test(content), "Referência interna em " + file);
    assert.ok(
      !/(?:mcp|id|app)\.test\.portfolio\.test|__Host-i09-session|portfolio-mcp-test|BEGIN PRIVATE KEY/iu.test(content),
      "Referência ao laboratório de identidade ou chave em " + file,
    );
    counts[extension]++;
  }
}

for (const page of ["index", "portfolio-ai", "portfolio-knowledge-service", "mcp-portfolio-server"]) {
  assert.ok(existsSync(path.join(app, page + ".html")), "HTML ausente em " + page);
  const rsc = path.join(app, page + ".rsc");
  // A página Portfolio AI tem uma região dinâmica com Cache Components.
  const segment = path.join(app, "portfolio-ai.segments", "portfolio-ai", "__PAGE__.segment.rsc");
  assert.ok(existsSync(rsc) || (page === "portfolio-ai" && existsSync(segment)), "RSC ausente em " + page);
}
scan(".next/static", ["js"]);
scan(app, ["html", "rsc"]);
assert.ok(counts.js > 0);
console.log(JSON.stringify(counts));
