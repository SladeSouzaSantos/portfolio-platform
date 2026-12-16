// Lab fixture only. Never imported in the Next.js application.
import { createHash, createPublicKey, randomBytes, verify } from "node:crypto";
import { request } from "node:https";
import { check } from "./local.mjs";
import { matrix } from "./realm.mjs";

function connect(lab, ca = lab.read("ca.pem")) {
  const cookies = new Map();
  return (url, fields, auth) => new Promise((resolve, reject) => {
    const target = new URL(url, lab.origin);
    check(target.origin === lab.origin, "UNEXPECTED_ORIGIN");
    const headers = { Host: target.host };
    if (fields) headers["Content-Type"] = "application/x-www-form-urlencoded";
    if (auth) headers.Authorization = "Basic " + Buffer.from("portfolio-bff:" + auth).toString("base64");
    if (cookies.size) headers.Cookie = [...cookies].map(([key, value]) => key + "=" + value).join("; ");
    const req = request({
      hostname: "127.0.0.1", port: lab.https, servername: lab.host, ca, rejectUnauthorized: true,
      agent: false, method: fields ? "POST" : "GET", path: target.pathname + target.search, headers,
    }, res => {
      for (const cookie of res.headers["set-cookie"] ?? []) {
        const pair = cookie.split(";")[0];
        cookies.set(pair.slice(0, pair.indexOf("=")), pair.slice(pair.indexOf("=") + 1));
      }
      let body = "";
      res.setEncoding("utf8");
      res.on("data", data => {
        body += data;
        if (body.length > 1_048_576) req.destroy(new Error("BODY_TOO_LARGE"));
      });
      res.on("error", reject);
      res.on("end", () => resolve({ status: res.statusCode, body, location: res.headers.location }));
    });
    req.on("error", reject);
    req.setTimeout(12_000, () => req.destroy(new Error("HTTPS_TIMEOUT")));
    req.end(fields ? new URLSearchParams(fields).toString() : undefined);
  });
}

async function json(get, url) {
  const res = await get(url);
  check(res.status === 200, "EXPECTED_200_" + res.status);
  return JSON.parse(res.body);
}

function claims(jwt, keys, lab) {
  const [head, payload, sig] = jwt.split(".");
  const header = JSON.parse(Buffer.from(head, "base64url"));
  const jwk = keys.find(k => k.kid === header.kid && k.use === "sig" && k.kty === "RSA");
  check(header.alg === "RS256" && jwk, "SIGNING_KEY");
  const key = createPublicKey({ key: jwk, format: "jwk" });
  check(verify("RSA-SHA256", Buffer.from(head + "." + payload), key, Buffer.from(sig, "base64url")), "SIGNATURE");
  const data = JSON.parse(Buffer.from(payload, "base64url"));
  check(data.iss === lab.issuer && data.sub && data.azp === "portfolio-bff", "TOKEN_IDENTITY");
  check(data.exp > Date.now() / 1000 && data.exp - data.iat <= 300, "TOKEN_TIME");
  return data;
}

const random = () => randomBytes(32).toString("base64url");

async function exercise(lab, discovery, keys, person, scope, negative) {
  const get = connect(lab);
  const verifier = random();
  const params = {
    client_id: "portfolio-bff", scope: "openid profile email" + (scope ? " " + scope : ""),
    response_type: "code", redirect_uri: lab.callback, nonce: random(), state: random(),
    code_challenge_method: "S256", code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  };
  const authorize = data => get(discovery.authorization_endpoint + "?" + new URLSearchParams(data));
  if (negative) {
    const attempt = { ...params, ...negative };
    if (negative.code_challenge_method === "") {
      delete attempt.code_challenge_method;
      delete attempt.code_challenge;
    }
    const res = await authorize(attempt);
    const returned = res.location && new URL(res.location, lab.origin);
    const errorParams = returned?.hash ? new URLSearchParams(returned.hash.slice(1)) : returned?.searchParams;
    const denied = returned && returned.origin + returned.pathname === lab.callback &&
      errorParams.has("error") && !errorParams.has("code") && !errorParams.has("access_token");
    check([400, 401, 403].includes(res.status) || denied, "FLOW_NOT_DENIED_" + Object.keys(negative)[0]);
    return;
  }
  const form = await authorize(params);
  const action = form.body.match(/<form[^>]*\bid="kc-form-login"[^>]*\baction="([^"]+)"/)?.[1];
  check(form.status === 200 && action, "LOGIN_FORM_" + form.status);
  const login = await get(action.replaceAll("&amp;", "&"), {
    username: "lab-" + person, password: lab.read(person),
  });
  check(login.status === 302 && login.location, "LOGIN_REDIRECT_" + login.status);
  const result = new URL(login.location);
  check(result.origin + result.pathname === lab.callback && result.searchParams.get("state") === params.state &&
    result.searchParams.get("iss") === lab.issuer && result.searchParams.has("code"), "CALLBACK");
  // Do not follow the redirect or expose the code to an application on the host.
  const exchange = await get(discovery.token_endpoint, {
    grant_type: "authorization_code", code: result.searchParams.get("code"),
    code_verifier: verifier, redirect_uri: lab.callback,
  }, lab.read("client"));
  check(exchange.status === 200, "CODE_EXCHANGE_" + exchange.status);
  const tokens = JSON.parse(exchange.body);
  const id = claims(tokens.id_token, keys, lab);
  const access = claims(tokens.access_token, keys, lab);
  check(id.nonce === params.nonce && id.aud === params.client_id && id.sub === access.sub, "ID_TOKEN");
  check(id.email_verified === true && id.email === person + "@" + lab.realm + ".invalid" &&
    id.name && !access.email && !access.name, "IDENTITY_CLAIMS");
  const expected = person === "reader" ? [matrix[0], matrix[4]] : matrix;
  const same = (actual, wanted) => JSON.stringify([actual].flat().sort()) === JSON.stringify(wanted.sort());
  check(same(access.portfolio_capabilities, expected.map(r => r[3])), "CAPABILITIES_" + person);
  const aud = [params.client_id];
  if (scope) {
    const rows = expected.filter(r => r[1] === scope);
    const target = rows[0][0];
    aud.push(target);
    check(access.scope.split(" ").includes(scope) &&
      same(access.resource_access?.[target]?.roles, rows.map(row => row[2])), "ROLE_MAPPING_" + scope);
  }
  check(same(access.aud, aud), "AUDIENCE_" + (scope || "BASE"));
}

export async function oidc(lab, other) {
  const get = connect(lab);
  const suffix = "/.well-known/openid-configuration";
  const discovery = await json(get, lab.issuer + suffix);
  const base = lab.issuer + "/protocol/openid-connect";
  check(discovery.issuer === lab.issuer && discovery.jwks_uri === base + "/certs" &&
    discovery.authorization_endpoint === base + "/auth" && discovery.token_endpoint === base + "/token" &&
    discovery.code_challenge_methods_supported.includes("S256"), "DISCOVERY");
  const { keys } = await json(get, discovery.jwks_uri);
  check(keys.some(k => k.kty === "RSA" && k.use === "sig") && keys.every(k => !k.d), "PUBLIC_JWKS");
  check((await get("/realms/" + other.realm + suffix)).status === 404, "CROSS_REALM");
  let caDenied = false;
  try { await connect(lab, other.read("ca.pem"))(lab.issuer + suffix); }
  catch (e) { caDenied = ["UNABLE_TO_VERIFY_LEAF_SIGNATURE", "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
    "SELF_SIGNED_CERT_IN_CHAIN", "CERT_SIGNATURE_FAILURE"].includes(e.code); }
  check(caDenied, "CROSS_CA");
  console.log(lab.name, "TLS discovery issuer JWKS isolated OK");

  for (const invalid of [
    { code_challenge_method: "" }, { code_challenge_method: "plain" },
    { redirect_uri: other.callback }, { redirect_uri: lab.callback + "/extra" },
    { response_type: "token" }, { client_id: "knowledge-api" }, { client_id: "mcp-api" },
  ]) await exercise(lab, discovery, keys, null, null, invalid);
  for (const grant_type of ["client_credentials", "password"]) {
    const res = await get(discovery.token_endpoint, { grant_type }, lab.read("client"));
    check([400, 401].includes(res.status) && JSON.parse(res.body).error === "unauthorized_client", "DISABLED_" + grant_type);
  }
  const wrong = await get(discovery.token_endpoint, { grant_type: "authorization_code", code: "synthetic" }, other.read("client"));
  check(wrong.status === 401 && ["invalid_client", "unauthorized_client"].includes(JSON.parse(wrong.body).error),
    "CROSS_CLIENT");
  console.log(lab.name, "negative PKCE callbacks flows and foreign client OK");
  for (const [person, scope] of [["reader", ""], ["operator", "ks-admin"], ["operator", "mcp-console"]]) {
    await exercise(lab, discovery, keys, person, scope);
    console.log(lab.name, "PKCE S256", person, scope || "base", "callback signatures claims OK");
  }
  return keys.map(k => k.kid);
}
