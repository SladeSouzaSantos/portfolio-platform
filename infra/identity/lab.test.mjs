import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { profile, root } from "./local.mjs";
import { makeDiscoveryTestRealm, makeRealm, matrix } from "./realm.mjs";

test("I-03.2 blocks both stacks before Docker, including an enabled BFF and unknown profiles", () => {
  for (const [args, expected, enabled = "false"] of [
    [["up", "dev"], "ISOLATION_REVIEW_REQUIRED"],
    [["up", "test"], "ISOLATION_REVIEW_REQUIRED"],
    [["verify"], "ISOLATION_REVIEW_REQUIRED"],
    [["up", "prod"], "INVALID_PROFILE"],
    [["up", "dev"], "BFF_MUST_BE_DISABLED", "true"],
    [["probe", "dev"], "INVALID_PROFILE"],
  ]) {
    const result = spawnSync(process.execPath, ["lab.mjs", ...args], {
      cwd: root, env: { PATH: "", BFF_INTEGRATION_ENABLED: enabled }, encoding: "utf8", windowsHide: true,
    });
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr.trim(), expected);
  }
});

test("MCP discovery realm limits exchange, mappings and grants to one reader and one observer", () => {
  const secrets = [];
  const realm = makeDiscoveryTestRealm(key => { secrets.push(key); return key; });
  assert.deepEqual(secrets.sort(), ["client", "observer", "reader"]);
  assert.equal(realm.realm, "portfolio-mcp-test");
  assert.equal(realm.sslRequired, "all");
  assert.equal(realm.registrationAllowed, false);
  assert.equal(realm.accessTokenLifespan, 60);
  assert.deepEqual(realm.clients.map(client => client.clientId), ["mcp-api", "portfolio-bff"]);
  const [resource, bff] = realm.clients;
  assert.equal(resource.bearerOnly, true);
  assert.equal(resource.standardFlowEnabled, false);
  assert.equal(bff.standardFlowEnabled, true);
  assert.equal(bff.clientAuthenticatorType, "client-secret");
  assert.equal(bff.attributes["pkce.code.challenge.method"], "S256");
  assert.equal(bff.attributes["standard.token.exchange.enabled"], "true");
  assert.deepEqual(bff.redirectUris, ["https://app.test.portfolio.test:3100/api/auth/callback/keycloak"]);
  assert.deepEqual(bff.optionalClientScopes, ["mcp-console"]);
  for (const client of realm.clients) {
    for (const flag of ["implicitFlowEnabled", "directAccessGrantsEnabled", "serviceAccountsEnabled",
      "publicClient", "fullScopeAllowed"]) assert.equal(client[flag], false);
  }
  assert.deepEqual(realm.users.map(user => [user.username, user.clientRoles]), [
    ["lab-reader", { "mcp-api": ["tool-discoverer"] }], ["lab-observer", {}],
  ]);
  assert.deepEqual(realm.roles.client["mcp-api"], [{ name: "tool-discoverer", composite: true,
    composites: { client: { "portfolio-bff": ["mcp.discover"] } } }]);
  assert.deepEqual(realm.clientScopeMappings, {
    "portfolio-bff": [{ client: "portfolio-bff", roles: ["mcp.discover"] }],
    "mcp-api": [{ clientScope: "mcp-console", roles: ["tool-discoverer"] }],
  });
  assert.doesNotMatch(JSON.stringify(realm), /knowledge-api|ks-admin|project-tool-reader|\.execute/);
});

for (const [name, https, next] of [["dev", 8443, 3000], ["test", 9443, 3100]]) {
  test(name + " realm template has a single confidential callback and scoped resource roles", () => {
    const lab = profile(name);
    const realm = makeRealm(lab, key => key);
    assert.equal(lab.issuer, `https://id.${name}.portfolio.test:${https}/realms/portfolio-${name}`);
    assert.equal(realm.realm, "portfolio-" + name);
    assert.equal(realm.sslRequired, "all");
    assert.equal(realm.registrationAllowed, false);
    assert.deepEqual(realm.clients.map(c => c.clientId).sort(), ["knowledge-api", "mcp-api", "portfolio-bff"]);
    for (const client of realm.clients) {
      const interactive = client.clientId === "portfolio-bff";
      assert.equal(client.standardFlowEnabled, interactive);
      assert.deepEqual(client.webOrigins, []);
      assert.deepEqual(client.redirectUris, interactive ?
        [`https://app.${name}.portfolio.test:${next}/api/auth/callback/keycloak`] : []);
      for (const flag of ["implicitFlowEnabled", "directAccessGrantsEnabled", "serviceAccountsEnabled",
        "publicClient", "fullScopeAllowed"]) assert.equal(client[flag], false);
      if (interactive) {
        assert.equal(client.clientAuthenticatorType, "client-secret");
        assert.equal(client.attributes["pkce.code.challenge.method"], "S256");
        assert.equal(client.attributes["standard.token.exchange.enabled"], "false");
        assert.deepEqual(client.optionalClientScopes, ["ks-admin", "mcp-console"]);
      } else {
        assert.equal(client.bearerOnly, true);
      }
    }
    assert.equal(new Set(matrix.map(row => row[3])).size, 6);
    assert.deepEqual(realm.users.map(u => u.username), ["lab-reader", "lab-operator"]);
    for (const user of realm.users) {
      assert.deepEqual(Object.keys(user.clientRoles).sort(), ["knowledge-api", "mcp-api"]);
      assert.equal(user.realmRoles, undefined);
    }
    assert.deepEqual(realm.users[0].clientRoles, {
      "knowledge-api": ["project-reader"], "mcp-api": ["tool-discoverer"],
    });
  });
}
