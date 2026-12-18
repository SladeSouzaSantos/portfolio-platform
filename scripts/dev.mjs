import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === "0") {
  throw new Error("Next DEV requires TLS certificate verification.");
}

const env = { ...process.env };
const localCa = fileURLToPath(new URL("../infra/dev/.local/studio-public/ca.crt", import.meta.url));
if (!env.NODE_EXTRA_CA_CERTS && existsSync(localCa)) env.NODE_EXTRA_CA_CERTS = localCa;

const supplied = process.argv.slice(2);
const hasHostname = supplied.some(argument => argument === "-H" || argument === "--hostname" || argument.startsWith("--hostname="));
const args = hasHostname ? supplied : ["--hostname", "127.0.0.1", ...supplied];
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const child = spawn(process.execPath, [next, "dev", ...args], { env, stdio: "inherit" });
child.once("exit", code => { process.exitCode = code ?? 1; });
