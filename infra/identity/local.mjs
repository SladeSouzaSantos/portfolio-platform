import { createPrivateKey, randomBytes, X509Certificate } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { makeRealm } from "./realm.mjs";

export const root = import.meta.dirname;
export const credentials = ["client", "operator", "reader", "idp-root", "session-root", "idp-password", "session-password"];

export function check(ok, code) {
  if (!ok) throw new Error(code);
}

export function profile(name) {
  check(["dev", "test"].includes(name), "INVALID_PROFILE");
  const [https, pg, next] = name === "dev" ? [8443, 55432, 3000] : [9443, 56432, 3100];
  const host = "id." + name + ".portfolio.test";
  const origin = "https://" + host + ":" + https;
  const app = "https://app." + name + ".portfolio.test:" + next;
  const realm = "portfolio-" + name;
  const dir = join(root, ".local", name);
  return {
    name, https, pg, next, host, origin, app, realm, dir,
    project: "portfolio-id-" + name, issuer: origin + "/realms/" + realm,
    callback: app + "/api/auth/callback/keycloak",
    read: file => readFileSync(join(dir, file), "utf8"),
  };
}

function privateFolder(dir) {
  mkdirSync(dir, { mode: 0o700 });
  if (process.platform === "win32") {
    const sid = execFileSync("whoami.exe", ["/user", "/fo", "csv", "/nh"], { encoding: "utf8" })
      .match(/S-1-\d+(?:-\d+)+/i)?.[0];
    check(sid, "WINDOWS_USER");
    execFileSync("icacls.exe", [dir, "/inheritance:r", "/grant:r", "*" + sid + ":(OI)(CI)F",
      "*S-1-5-18:(OI)(CI)F"], { stdio: "pipe" });
  }
}

function certificates(lab, save) {
  const binary = process.platform === "win32" ? "C:\\Program Files\\Git\\usr\\bin\\openssl.exe" : "openssl";
  function openssl(...args) {
    execFileSync(binary, args, { cwd: lab.dir, stdio: "pipe", windowsHide: true });
  }
  const generate = ["req", "-new", "-newkey", "rsa:3072", "-noenc", "-sha256"];
  openssl(...generate, "-x509", "-days", "90", "-subj", "/CN=" + lab.realm + "-local-CA",
    "-addext", "basicConstraints=critical,CA:TRUE,pathlen:0", "-addext", "keyUsage=critical,keyCertSign,cRLSign",
    "-keyout", "ca.key", "-out", "ca.pem");
  for (const [key, host] of [["https", lab.host], ["idp", "idp-db"], ["session", "session-db"]]) {
    const san = "DNS:" + host + (key === "https" ? "" : ",IP:127.0.0.1");
    save(key + ".ext", "basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\n" +
      "extendedKeyUsage=serverAuth\nsubjectAltName=" + san + "\n");
    openssl(...generate, "-subj", "/CN=" + host, "-keyout", key + ".key", "-out", key + ".csr");
    openssl("x509", "-req", "-in", key + ".csr", "-CA", "ca.pem", "-CAkey", "ca.key",
      "-set_serial", "0x" + randomBytes(16).toString("hex"), "-extfile", key + ".ext",
      "-days", "60", "-sha256", "-out", key + ".crt");
  }
}

export function prepare(lab, allowCreate) {
  const parent = join(root, ".local");
  check(!existsSync(parent) || !lstatSync(parent).isSymbolicLink(), "INVALID_LOCAL_PATH");
  if (!existsSync(lab.dir)) {
    check(allowCreate, "LAB_NOT_INITIALIZED");
    if (!existsSync(parent)) privateFolder(parent);
    privateFolder(lab.dir);
    const save = (file, data) => writeFileSync(join(lab.dir, file), data, { flag: "wx", mode: 0o600 });
    certificates(lab, save);
    for (const key of credentials) save(key, randomBytes(32).toString("hex"));
    save("realm.json", JSON.stringify(makeRealm(lab, lab.read)));
    save("owner", randomBytes(16).toString("hex"));
  }
  check(!lstatSync(lab.dir).isSymbolicLink(), "INVALID_PROFILE_PATH");
  lab.owner = lab.read("owner");
  check(/^[0-9a-f]{32}$/.test(lab.owner), "INVALID_LAB_OWNER");
}

export function validate(lab) {
  for (const key of credentials) check(/^[0-9a-f]{64}$/.test(lab.read(key)), "INVALID_SECRET_FILE");
  check(lab.read("realm.json") === JSON.stringify(makeRealm(lab, lab.read)), "REALM_DRIFT");
  const ca = new X509Certificate(lab.read("ca.pem"));
  const valid = cert => Date.parse(cert.validFrom) <= Date.now() && Date.now() < Date.parse(cert.validTo);
  check(ca.ca && valid(ca) && ca.verify(ca.publicKey), "INVALID_CA");
  for (const [key, host] of [["https", lab.host], ["idp", "idp-db"], ["session", "session-db"]]) {
    const cert = new X509Certificate(lab.read(key + ".crt"));
    check(!cert.ca && valid(cert) && cert.verify(ca.publicKey) && cert.checkHost(host) &&
      (key === "https" || cert.checkIP("127.0.0.1")) &&
      cert.checkPrivateKey(createPrivateKey(lab.read(key + ".key"))), "INVALID_LAB_CERT");
  }
}
