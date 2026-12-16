import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { bffErrorCodes, type BffErrorCode } from "../../src/contracts/bff/errors.ts";
import { integrationErrorMessage } from "../../src/lib/integration-messages.ts";
import { createRequestContext } from "../../src/server/http/context.ts";
import { BffFault, toSafeBffError } from "../../src/server/http/errors.ts";
import ptBR from "../../src/utils/integration.pt-BR.json" with { type: "json" };

const directory = new URL("../../src/utils/", import.meta.url);

function checkEntries(value: unknown, path: string) {
  if (typeof value === "string") {
    // O Studio representa a ausência de uma ação opcional com um rótulo vazio.
    if (path.startsWith("knowledge-studio.") && path.endsWith(".action_label") && !value) return;
    assert.ok(value.trim(), path);
    assert.doesNotMatch(value, /\uFFFD/, path);
    return;
  }
  assert.ok(value && typeof value === "object", path);
  assert.ok(Object.keys(value).length, path);
  for (const [key, entry] of Object.entries(value)) {
    assert.ok(key.trim(), path);
    checkEntries(entry, path + "." + key);
  }
}

for (const file of readdirSync(directory).filter(name => name.endsWith(".json"))) {
  test("Catálogo JSON íntegro em " + file, () => {
    const bytes = readFileSync(new URL(file, directory));
    const catalog = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    assert.ok(!Array.isArray(catalog) && typeof catalog === "object");
    checkEntries(catalog, file);
    if (file.startsWith("integration.")) {
      assert.deepEqual(Object.keys(catalog).sort(), [...bffErrorCodes].sort());
    }
  });
}

test("Cada código tem tradução em pt-BR e o contrato serializado independe do idioma", () => {
  const context = createRequestContext();
  for (const code of bffErrorCodes) {
    const fault = new BffFault(code, "unknown", 503);
    fault.message = "synthetic-private";
    const safe = toSafeBffError(fault, context);
    assert.deepEqual(safe, { code, correlationId: context.correlationId, outcome: "unknown" });
    assert.equal(integrationErrorMessage(safe.code), ptBR[code]);
    assert.ok(ptBR[code].trim());
  }
});

test("Códigos desconhecidos e dados externos nunca viram mensagens ou chaves herdadas", () => {
  const context = createRequestContext();
  for (const code of [null, undefined, 503, {}, ["REQUEST_INVALID"], "__proto__", "constructor", "toString", "PRIVATE_DETAIL"]) {
    assert.equal(integrationErrorMessage(code), ptBR.INTERNAL_ERROR);
    const safe = toSafeBffError(new BffFault(code as BffErrorCode), context);
    assert.deepEqual(safe, { code: "INTERNAL_ERROR", correlationId: context.correlationId, outcome: "unknown" });
  }
  const external = { code: "REQUEST_INVALID", message: "synthetic-private" };
  assert.equal(toSafeBffError(external, context).code, "INTERNAL_ERROR");
  assert.equal(integrationErrorMessage(external), ptBR.INTERNAL_ERROR);
});
