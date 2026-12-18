import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync, realpathSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const root = process.cwd(), temporaryRoot = path.join(root, ".next");
mkdirSync(temporaryRoot, { recursive: true });
const fixture = mkdtempSync(path.join(temporaryRoot, "bff-boundary-"));
function checkBoundary() {
  const app = path.join(fixture, "app"); mkdirSync(app);
  writeFileSync(path.join(fixture, "package.json"), JSON.stringify({ name: "bff-boundary-fixture", private: true }));
  writeFileSync(path.join(fixture, "next.config.mjs"), `export default { turbopack: { root: ${JSON.stringify(root)} } };`);
  writeFileSync(path.join(fixture, "tsconfig.json"), JSON.stringify({ extends: "../../tsconfig.json", include: ["app/**/*.tsx", ".next/types/**/*.ts"], exclude: ["node_modules"] }));
  writeFileSync(path.join(app, "layout.tsx"), 'export default function Layout({children}: {children: React.ReactNode}) { return <html lang="pt-BR"><body>{children}</body></html>; }');
  const source = path.relative(app, path.join(root, "src/server/config/environment.ts")).replaceAll("\\", "/");
  const mcp = path.relative(app, path.join(root, "src/server/mcp/adapter.ts")).replaceAll("\\", "/");
  const chat = path.relative(app, path.join(root, "src/server/portfolio-ai/chat.ts")).replaceAll("\\", "/");
  const presentation = path.relative(app, path.join(root, "src/lib/integration-messages.ts")).replaceAll("\\", "/");
  writeFileSync(path.join(app, "message.tsx"), `"use client";
  import { integrationErrorMessage } from ${JSON.stringify(presentation)};
  export default function Message() { return <p>{integrationErrorMessage("INTERNAL_ERROR")}</p>; }`);
  const component = `import { readServerConfig } from ${JSON.stringify(source)};
  import { discoverMcp } from ${JSON.stringify(mcp)};
  import { createPortfolioChat } from ${JSON.stringify(chat)};
  import Message from "./message";
  export default function Page() {
    const config = readServerConfig({ BFF_ENV: "dev" });
    return <><p>{String(config.integrationEnabled)} {typeof discoverMcp} {typeof createPortfolioChat}</p><Message /></>;
  }`;
  const build = () => spawnSync(process.execPath, [require.resolve("next/dist/bin/next"), "build", fixture], { cwd: root, encoding: "utf8", timeout: 120000, env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } });

  writeFileSync(path.join(app, "page.tsx"), component);
  const server = build();
  assert.equal(server.status, 0, server.stdout + server.stderr);
  writeFileSync(path.join(app, "page.tsx"), '"use client";\n' + component);
  const client = build();
  assert.equal(client.status, 1, client.error?.message ?? client.stdout + client.stderr);
  assert.match(client.stdout + client.stderr, /server-only|only works in a Server Component/i);
  console.log(JSON.stringify({ serverComponentBuild: server.status, clientComponentImportRejected: true, clientComponentBuild: client.status }));
}

try {
  checkBoundary();
} finally {
  // Remove somente a fixture criada nesta execução, inclusive em caso de falha.
  const resolved = realpathSync(fixture);
  assert.equal(realpathSync(temporaryRoot), path.join(realpathSync(root), ".next"));
  assert.equal(resolved, path.join(realpathSync(temporaryRoot), path.basename(fixture)));
  assert.match(path.basename(resolved), /^bff-boundary-/);
  rmSync(resolved, { recursive: true });
}
