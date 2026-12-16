import { randomUUID } from "node:crypto";
import { createConnection } from "node:net";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { check, profile, root } from "./local.mjs";

const proxy = "docker.io/library/haproxy:3.4.9-trixie@sha256:39bdd1c7c84c0ecdf74a3c72163195d2debbb6aeb0518059cb9bd88763fa38ac";
const postgres = "docker.io/library/postgres:18.7@sha256:64c8b0d31e4ab6ea665e8426ea406a94bf52de3c05b3a4a8bf713704eefa9328";
const restricted = ["--rm", "--read-only", "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
  "--label", "io.portfolio.identity.probe=true", "--pull", "never"];
const pairs = [profile("dev"), profile("test")];

async function local(port) {
  await new Promise((resolve, reject) => {
    const socket = createConnection(port, "127.0.0.1");
    socket.setTimeout(3000, () => socket.destroy(new Error("LOOPBACK_TIMEOUT")));
    socket.on("error", reject);
    socket.on("connect", () => { socket.destroy(); resolve(); });
  });
}

export async function probe(docker) {
  const prefix = "portfolio-id-probe-" + randomUUID().slice(0, 12);
  const networks = new Map();
  const containers = [];
  let ambiguous = false;
  try {
    for (const name of ["dev", "test", "external"]) {
      const id = docker(["network", "create", "--driver", "bridge", "--label", "io.portfolio.identity.probe=true",
        ...(name === "external" ? [] : ["--opt", "com.docker.network.bridge.enable_ip_masquerade=false"]),
        prefix + "-" + name]);
      check(/^[0-9a-f]{64}$/.test(id), "INVALID_NETWORK_ID");
      networks.set(name, id);
    }
    for (const lab of pairs) {
      const id = docker(["run", "-d", ...restricted, "--network", networks.get(lab.name),
        "--name", prefix + "-" + lab.name, "-p", "127.0.0.1:" + lab.https + ":8443",
        "-p", "127.0.0.1:" + lab.pg + ":5432", "--mount", "type=bind,src=" + join(root, "probe.cfg") +
        ",dst=/probe.cfg,readonly", proxy, "haproxy", "-db", "-f", "/probe.cfg"]);
      check(/^[0-9a-f]{64}$/.test(id), "INVALID_CONTAINER_ID");
      containers.push(id);
      lab.id = id;
    }
    await wait(1000);
    for (const lab of pairs) {
      const [ip, gateway] = docker(["inspect", "--format",
        "{{range .NetworkSettings.Networks}}{{.IPAddress}} {{.Gateway}}{{end}}", lab.id]).split(" ");
      check(ip && gateway, "INVALID_NETWORK");
      console.log(lab.name, "HAProxy", ip, "gateway", gateway);
      let index = 0;
      async function observed(label) {
        await wait(400);
        const logs = docker(["logs", lab.id]).split(/\r?\n/).filter(l => l.startsWith("src="));
        const rows = logs.slice(index);
        index = logs.length;
        console.log(lab.name, label, rows.length ? rows.join(" ") : "no arrivals");
        return rows.map(row => {
          const match = /^src=([\d.]+) dst=([\d.]+):(8443|5432)$/.exec(row);
          check(match && match[2] === ip, "INVALID_LOG");
          return match[1];
        });
      }
      await local(lab.https);
      await local(lab.pg);
      const host = await observed("loopback");
      check(host.length === 2 && host[0] === host[1], "NO_HOST_BASELINE");
      for (const name of [lab.name === "dev" ? "test" : "dev", "external"]) {
        for (const [address, https, pg] of [[ip, 8443, 5432], ["host.docker.internal", lab.https, lab.pg]]) {
          const result = docker(["run", ...restricted, "--network", networks.get(name), "--tmpfs", "/var/lib/postgresql",
            "--entrypoint", "bash", postgres, "-ec",
            'getent ahostsv4 "$1" >/dev/null; for port in "$2" "$3"; do ' +
            'if timeout 3 bash -c \'exec 3<>/dev/tcp/$1/$2\' probe "$1" "$port" 2>/dev/null; ' +
            'then echo CONNECTED; else echo UNREACHABLE; fi; done', "probe", address, String(https), String(pg)]);
          const arrivals = await observed(name + " via " + address + " " + result.replace(/\s+/g, "/"));
          check(arrivals.length === (result.match(/CONNECTED/g) ?? []).length, "PROBE_INCONCLUSIVE");
          if (arrivals.includes(host[0])) ambiguous = true;
        }
      }
    }
    check(!ambiguous, "AMBIGUOUS_PROXY_SOURCE");
  } finally {
    let failed = false;
    for (const id of containers) {
      try { docker(["stop", "-t", "3", id]); } catch { failed = true; }
    }
    for (const id of networks.values()) {
      try { docker(["network", "rm", id]); } catch { failed = true; }
    }
    check(!failed, "PROBE_CLEANUP_REQUIRED");
  }
}
