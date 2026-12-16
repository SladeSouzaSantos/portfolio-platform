import { spawnSync } from "node:child_process";
import { check, credentials } from "./local.mjs";
import { oidc } from "./oidc.test.mjs";

function inspectDb(lab, other, name) {
  const service = name + "-db";
  const { id } = lab.state[service];
  const query = sql => lab.docker(["exec", "--user", "postgres", id, "psql", "-XAtq",
    "-v", "ON_ERROR_STOP=1", "-d", database, "-c", sql]);
  const database = (name === "idp" ? "keycloak_" : "sessions_") + lab.name;
  const role = name === "idp" ? "keycloak" : "sessions";
  check(query("SELECT datname FROM pg_database WHERE NOT datistemplate AND datname <> 'postgres'") === database,
    "DATABASE_ISOLATION");
  check(query("SELECT current_setting('server_version_num')") === "180007", "POSTGRES_VERSION");
  check(query("SELECT rolsuper OR rolcreatedb OR rolcreaterole FROM pg_roles WHERE rolname='" + role + "'") === "f",
    "ROLE_PRIVILEGES");
  if (name === "idp") {
    check(query("SELECT name FROM realm WHERE name <> 'master'") === lab.realm, "REALM_SET");
    const clients = " FROM client c JOIN realm r ON c.realm_id=r.id WHERE r.name='" + lab.realm + "' ";
    check(query("SELECT count(*)" + clients +
      "AND c.client_id IN ('portfolio-bff','knowledge-api','mcp-api') AND c.enabled " +
      "AND NOT (c.public_client OR c.implicit_flow_enabled OR c.direct_access_grants_enabled " +
      "OR c.service_accounts_enabled OR c.full_scope_allowed) " +
      "AND c.standard_flow_enabled = (c.client_id='portfolio-bff') " +
      "AND c.bearer_only = (c.client_id<>'portfolio-bff')") === "3", "CLIENT_FLAGS");
    check(query("SELECT value FROM redirect_uris WHERE client_id IN (SELECT c.id" + clients +
      "AND c.client_id IN ('portfolio-bff','knowledge-api','mcp-api'))") === lab.callback, "REDIRECT_ALLOWLIST");
    check(query("SELECT count(*) FROM pg_stat_activity a JOIN pg_stat_ssl s USING(pid) " +
      "WHERE a.usename='keycloak' AND s.ssl") > 0, "IDP_DB_TLS");
    check(query("SELECT count(*) FROM user_entity u JOIN realm r ON r.id=u.realm_id " +
      "WHERE r.name='" + lab.realm + "' AND u.enabled AND username IN ('lab-reader','lab-operator')") === "2",
    "SYNTHETIC_USERS");
  } else {
    check(query("SELECT has_schema_privilege('sessions','public','CREATE')") === "f", "SESSION_SCHEMA_PRIVILEGES");
  }

  // Both attempts target the same live server. The foreign password travels by stdin only.
  const result = lab.docker(["exec", "-i", id, "bash", "-ec", String.raw`
    bash /lab/check-db.sh </dev/null || exit 10
    IFS= read -r PGPASSWORD || exit 11
    export PGPASSWORD PGSSLMODE=verify-full PGSSLROOTCERT=/run/secrets/ca
    if msg=$(psql -XAtq -h 127.0.0.1 -U "$LAB_ROLE" -d "$POSTGRES_DB" -c 'SELECT 1' 2>&1); then exit 1; fi
    [[ "$msg" == *"password authentication failed"* ]] || exit 12
    echo DENIED
  `], {}, other.read(name + "-password") + "\n");
  check(result === "DENIED", "CROSS_DATABASE_PASSWORD");

  const foreign = other.state[service].networks[other.project + "_" + name];
  const own = lab.state[service].networks[lab.project + "_" + name];
  check(foreign.NetworkID !== own.NetworkID && foreign.IPAddress !== own.IPAddress, "NETWORK_COLLISION");
  const access = lab.docker(["exec", id, "bash", "-ec",
    'probe() { timeout 3 bash -c \'exec 3<>/dev/tcp/$1/5432\' probe "$1"; }; ' +
    'probe "$1"; if probe "$2" 2>/dev/null; then echo OPEN; else echo CLOSED; fi',
    "network", own.IPAddress, foreign.IPAddress]);
  check(access === "CLOSED", "CROSS_NETWORK_ACCESS");
}

function sessionTLS(lab, caFolder) {
  return spawnSync("C:\\Program Files\\Git\\usr\\bin\\openssl.exe", [
    "s_client", "-brief", "-connect", "127.0.0.1:" + lab.pg, "-starttls", "postgres",
    "-verify_ip", "127.0.0.1", "-verify_return_error", "-verifyCAfile", "ca.pem",
  ], { input: "", cwd: caFolder, timeout: 10_000, encoding: "utf8", windowsHide: true });
}

export async function verify(dev, test) {
  const all = [dev, test].flatMap(lab => credentials.map(lab.read));
  check(new Set(all).size === all.length, "CREDENTIAL_REUSE");
  check(dev.read("ca.pem") !== test.read("ca.pem"), "CA_REUSE");
  const keysets = [];
  for (const [lab, other] of [[dev, test], [test, dev]]) {
    const tls = sessionTLS(lab, lab.dir);
    check(tls.status === 0 && /Verification: OK/.test(tls.stderr), "SESSION_TLS");
    const foreign = sessionTLS(lab, other.dir);
    check(foreign.status !== 0 && /certificate verify failed/i.test(foreign.stderr), "SESSION_CROSS_CA");
    for (const name of ["idp", "session"]) inspectDb(lab, other, name);
    console.log(lab.name, "dedicated PostgreSQL TLS roles negative password and network checks OK");
    keysets.push(await oidc(lab, other));
  }
  check(!keysets[0].some(kid => keysets[1].includes(kid)), "SIGNING_KEY_REUSE");
  console.log("OIDC_DB_CHECKS_OK");
}
