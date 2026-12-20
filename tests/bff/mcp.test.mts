import assert from "node:assert/strict";
import test from "node:test";
import { validateMcpArguments } from "../../src/contracts/bff/mcp-arguments.ts";
import { readToolCall } from "../../src/server/mcp/tools.ts";
import text from "../../src/utils/mcp-console.pt-BR.json" with { type: "json" };
import { readServerConfig } from "../../src/server/config/environment.ts";
import type { requestUpstream } from "../../src/server/http/client.ts";
import { createRequestContext } from "../../src/server/http/context.ts";
import { BffFault, toSafeBffError } from "../../src/server/http/errors.ts";
import { executeHttpRequest, type HttpFetch } from "../../src/server/http/transport.ts";
import { discoverMcp } from "../../src/server/mcp/adapter.ts";
import { mcpVersion } from "../../src/server/mcp/protocol.ts";

const config = readServerConfig({ BFF_ENV: "dev" });
const context = createRequestContext();
const codes = { category: ["PERSONAL", "PROFESSIONAL", "STUDY", "CONTRIBUTION", "UNKNOWN"],
  status: ["COMPLETED", "IN_PROGRESS", "PENDING_COMPLETION", "INTERRUPTED", "UNKNOWN", "PLANNED", "ABANDONED"] };
const project = { id: "sample", title: "Synthetic project", category: "PERSONAL", technologies: [], visibility: "PRIVATE" };
const experience = { id: "sample", title: "Synthetic experience", role: "Synthetic", startDate: "2025-01", endDate: null,
  currentAsOf: "2025-12-31", status: "CURRENT_AS_OF" };
const education = { id: "sample", title: "Synthetic education", institution: "Synthetic", status: "UNKNOWN" };
const detail = (data: unknown) => ({ found: true, message: "synthetic-remote-message", data });
const cases = [
  ["listProjects", {}, [project], "list"],
  ["findProjectsByTechnology", { technology: "Java" }, [project], "list"],
  ["findProjectsByCategory", { category: "PERSONAL" }, [project], "list"],
  ["getProjectDetails", { id: "SAMPLE" }, [detail({ ...project, description: "Synthetic", sourceType: "project", role: null,
    repositoryUrl: null, demoUrl: null, sourceUrl: null })], "detail"],
  ["listExperiences", {}, [experience], "list"],
  ["getExperienceDetails", { id: "sample" }, [detail({ ...experience, description: null, areas: [], technologies: [],
    relatedProjectIds: [], sourceUrl: null })], "detail"],
  ["findExperiencesByTechnology", { technology: "Java" }, [experience], "list"],
  ["calculateExperienceDuration", { area: "engineering" }, [{ area: "engineering", calendarMonths: 13, experienceIds: [],
    limitation: "Synthetic", years: 1, months: 1, formattedDuration: "Synthetic" }], "value"],
  ["listEducations", {}, [education], "list"],
  ["findEducationsByStatus", { status: "UNKNOWN" }, [education], "list"],
  ["getEducationDetails", { id: "sample" }, [detail({ ...education, issuer: "Synthetic", level: "UNKNOWN", completedAt: null,
    awardedAt: null, expectedWindow: null, statusDetail: null, evidence: "Synthetic", competencies: [], limitations: [] })], "detail"],
  ["listCourseTracks", {}, [{ id: "sample", name: "Synthetic", focus: "Synthetic", completedCourses: 0 }], "list"],
  ["listCompletedCourses", { trackId: "sample" }, [{ id: "sample", title: "Synthetic", provider: "Synthetic", status: "COMPLETED",
    hours: null, verification: "Synthetic", skills: [], evidenceVisibility: "Synthetic" }], "list"],
  ["countCompletedCourses", {}, ["0"], "value"],
  ["getCompletedCourseStatistics", {}, [{ total: 0, byProvider: {}, byTrack: {}, limitation: "Synthetic" }], "value"],
  ["listSkills", {}, ["001", "Java"], "list"],
  ["getSkillEvidence", { skill: "java" }, [detail({ skill: "Java", professional: [], projects: [], education: [], courseTracks: [] })], "detail"],
] as const;

const tools = cases.map(([name, args]) => {
  const keys = Object.keys(args);
  return { name, description: "Synthetic", inputSchema: {
    type: "object", properties: Object.fromEntries(keys.map(key => [key, {
      type: "string", ...((key === "category" || key === "status") ? { enum: codes[key] } : {}),
    }])), required: keys,
  } };
});
const ok = (id: number, result: unknown) => Response.json({ jsonrpc: "2.0", id, result });
const discovery = { supportedVersions: [mcpVersion], capabilities: { tools: {} } };
function provider(run: (id: number, method: string, args: Record<string, unknown>) => Response): HttpFetch {
  return async (url, request) => {
    assert.equal(url, "http://127.0.0.1:8083/mcp");
    assert.equal(request.method, "POST");
    assert.equal(request.cache, "no-store");
    const headers = new Headers(request.headers);
    const { id, method, params } = JSON.parse(String(request.body));
    assert.equal(headers.get("Mcp-Method"), method);
    assert.equal(headers.get("MCP-Protocol-Version"), mcpVersion);
    assert.equal(params._meta["io.modelcontextprotocol/protocolVersion"], mcpVersion);
    assert.equal(headers.get("Mcp-Name"), params.name ?? null);
    if (method === "server/discover") return ok(id, discovery);
    if (method === "tools/list") return ok(id, { tools });
    return run(id, method, params);
  };
}
const via = (fetch: HttpFetch) => {
  const transport: typeof requestUpstream =
    (config, request, context, signal) => executeHttpRequest(config, request, context, fetch, signal);
  return { transport, allowedTools: cases.map(([name]) => name) };
};
const fault = (code: string) => (error: unknown) => error instanceof BffFault && error.code === code;

test("Negocia descoberta e valida os parâmetros e os resultados das 17 Tools fixadas", async () => {
  let called = 0;
  const client = await discoverMcp(config, context, via(provider((id, method, params) => {
    const [name, args, rows] = cases[called++];
    assert.equal(method, "tools/call");
    assert.equal(params.name, name);
    assert.deepEqual(params.arguments, args);
    return ok(id, { resultType: "complete", isError: false,
      content: rows.map(row => ({ type: "text", text: typeof row === "string" ? row : JSON.stringify(row) })) });
  })));
  assert.equal(client.version, mcpVersion);
  assert.equal(client.tools.length, 17);
  assert.equal(client.tools.filter(tool => !Object.keys(tool.inputSchema.properties ?? {}).length).length, 7);
  for (const [name, args] of cases) {
    const tool = client.tools.find(tool => tool.name === name)!;
    assert.deepEqual(validateMcpArguments(tool, args), [], name);
    assert.deepEqual(readToolCall(name, args), { name, arguments: args });
  }
  for (const [name, args, rows, kind] of cases) {
    const result = await client.execute(name, args, context);
    assert.equal(result.kind, kind);
    assert.doesNotMatch(JSON.stringify(result), /synthetic-remote-message/);
    if (result.kind === "list") assert.deepEqual(result.items, rows);
  }
  assert.equal(called, 17);
});

test("Formulários do catálogo usam as mesmas negativas do validador server-side", async () => {
  const client = await discoverMcp(config, context, via(provider(() => assert.fail("execução indevida"))));
  const invalid = [
    ["listProjects", { limit: 1 }, "unexpected"],
    ["listSkills", [], "object"],
    ["getProjectDetails", {}, "required"],
    ["getExperienceDetails", { id: " " }, "required"],
    ["getEducationDetails", { id: 1 }, "text"],
    ["getSkillEvidence", { skill: "a".repeat(201) }, "length"],
    ["getSkillEvidence", { skill: "a\u0000b" }, "characters"],
    ["findProjectsByCategory", { category: "personal" }, "choice"],
    ["findEducationsByStatus", { status: "complete" }, "choice"],
    ["calculateExperienceDuration", { area: "all" }, "area"],
  ] as const;
  for (const [name, args, code] of invalid) {
    const tool = client.tools.find(tool => tool.name === name)!;
    assert.equal(validateMcpArguments(tool, args)[0]?.code, code, name);
    assert.throws(() => readToolCall(name, args), fault("REQUEST_INVALID"));
    assert.ok(text.discovery.arguments.issues[code].trim());
  }
  const duration = client.tools.find(tool => tool.name === "calculateExperienceDuration")!;
  assert.equal(duration.inputSchema.properties?.area.enum, undefined);
  assert.deepEqual(validateMcpArguments(duration, { area: "software-development" }), []);
});

test("Execução sem autorização padrão e argumentos ou ferramentas forjadas falham antes do transporte", async () => {
  await assert.rejects(discoverMcp(config, context), fault("INTEGRATION_DISABLED"));
  const transport = via(provider(() => { throw new Error("unexpected execution"); }));
  const catalogOnly = await discoverMcp(config, context, { transport: transport.transport });
  await assert.rejects(catalogOnly.execute("listProjects", {}, context), fault("INTEGRATION_DISABLED"));
  const client = await discoverMcp(config, context, { ...transport, allowedTools: ["listProjects"] });
  await assert.rejects(client.execute("listSkills", {}, context), fault("INTEGRATION_DISABLED"));
  for (const [name, args] of [["__proto__", {}], ["getRawSecret", {}], ["listProjects", { limit: 1 }],
    ["findProjectsByCategory", { category: "personal" }], ["getExperienceDetails", { experienceId: "sample" }],
    ["getSkillEvidence", { skill: " " }], ["getSkillEvidence", { skill: "x".repeat(201) }], ["calculateExperienceDuration", { area: "all" }]]) {
    await assert.rejects(client.execute(name, args, context), fault("REQUEST_INVALID"));
  }
});

test("SSE aceita fragmentação UTF-8 e CRLF, ignora notificação e cancela ao receber a resposta correlacionada", async () => {
  let cancelled = false;
  const fetch = provider((id) => {
    const bytes = new TextEncoder().encode(': comentário\r\n\r\ndata: {"jsonrpc":"2.0","method":"notifications/progress"}\r\n\r\n' +
      'event: message\r\ndata: {"jsonrpc":"2.0",\r\ndata: "id":' + id + ',"result":{"content":[{"type":"text","text":"ação"}]}}\r\n\r\n');
    return new Response(new ReadableStream<Uint8Array>({
      start(controller) { for (const byte of bytes) controller.enqueue(Uint8Array.of(byte)); },
      cancel() { cancelled = true; },
    }), { headers: { "Content-Type": "text/event-stream" } });
  });
  const client = await discoverMcp(config, context, via(fetch));
  assert.deepEqual(await client.execute("listSkills", {}, context), { kind: "list", items: ["ação"] });
  assert.equal(cancelled, true);
});

test("RPC, erro da Tool, ausência, lista vazia e resposta corrompida são distinguíveis", async () => {
  let expected: (id: number) => Response = id => ok(id, { content: [] });
  const client = await discoverMcp(config, context, via(provider(id => expected(id))));
  assert.deepEqual(await client.execute("listProjects", {}, context), { kind: "list", items: [] });
  expected = id => ok(id, { content: [{ type: "text", text: JSON.stringify({ found: false, message: "private", data: null }) }] });
  assert.deepEqual(await client.execute("getProjectDetails", { id: "sample" }, context), { kind: "detail", found: false, data: null });
  expected = id => ok(id, { content: [{ type: "text", text: JSON.stringify(detail({
    ...project, description: "Synthetic", sourceType: "project", role: null, demoUrl: null, sourceUrl: null,
    repositoryUrl: "https://private.invalid/synthetic",
  })) }] });
  await assert.rejects(client.execute("getProjectDetails", { id: "sample" }, context), fault("UPSTREAM_RESPONSE_INVALID"));
  expected = id => ok(id, { isError: true, content: [{ type: "text", text: "private" }] });
  await assert.rejects(client.execute("listProjects", {}, context), fault("MCP_TOOL_ERROR"));
  expected = id => Response.json({ jsonrpc: "2.0", id, error: { code: -32603, message: "private", data: "private" } });
  await assert.rejects(client.execute("listProjects", {}, context), error => {
    assert.equal(toSafeBffError(error, context).code, "MCP_PROTOCOL_ERROR");
    assert.doesNotMatch(String(error), /private/);
    return true;
  });
  for (const malformed of [
    (id: number) => ok(id + 1, { content: [] }),
    (id: number) => ok(id, { content: [{ type: "image", data: "private" }] }),
    (id: number) => ok(id, { content: [{ type: "text", text: JSON.stringify({ ...project, secret: "private" }) }] }),
    (id: number) => new Response('data: {"jsonrpc":"2.0","id":' + (id + 1) + ',"result":{}}\n\n',
      { headers: { "Content-Type": "text/event-stream" } }),
    (id: number) => Response.json({ jsonrpc: "2.0", id, result: { content: [] } }, { headers: { "Mcp-Session-Id": "legacy" } }),
  ]) {
    expected = malformed;
    await assert.rejects(client.execute("listProjects", {}, context), fault("UPSTREAM_RESPONSE_INVALID"));
  }
});

test("Versão, paginação e drift de schema falham fechados", async () => {
  for (const result of [
    { tools, nextCursor: "page-two" },
    { tools: tools.slice(1) },
    { tools: [tools[0], ...tools.slice(0, 16)] },
    { tools: tools.map(item => item.name === "findProjectsByCategory" ? { ...item, inputSchema: { type: "object" } } : item) },
  ]) {
    await assert.rejects(discoverMcp(config, context, via(async (_url, init) => {
      const { id, method } = JSON.parse(String(init.body));
      return ok(id, method === "server/discover" ? discovery : result);
    })), fault("UPSTREAM_RESPONSE_INVALID"));
  }
  await assert.rejects(discoverMcp(config, context, via(async () => ok(1, { ...discovery, supportedVersions: ["2025-11-25"] }))),
    fault("MCP_PROTOCOL_ERROR"));
});

test("Descoberta respeita indisponibilidade, abort e prazo, sem repetir POST", async () => {
  let calls = 0;
  await assert.rejects(discoverMcp(config, context, via(async () => {
    calls++;
    throw new Error("private");
  })), fault("UPSTREAM_UNAVAILABLE"));
  const controller = new AbortController();
  const pending = discoverMcp(config, context, { ...via(async () => new Promise(() => {})), signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, fault("REQUEST_CANCELLED"));
  const short = readServerConfig({ BFF_ENV: "dev", BFF_DISCOVERY_TIMEOUT_MS: "10" });
  await assert.rejects(discoverMcp(short, context, via(async () => {
    calls++;
    return new Promise(() => {});
  })), fault("UPSTREAM_TIMEOUT"));
  assert.equal(calls, 2);
});
