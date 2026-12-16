import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { profile, root } from "./local.mjs";
import { makeRealm, matrix } from "./realm.mjs";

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
