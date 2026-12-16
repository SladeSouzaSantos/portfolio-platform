import { randomUUID } from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { createConnection, isIPv4 } from "node:net";
import { dirname, resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

const postgresImage = "docker.io/library/postgres:18.7@sha256:64c8b0d31e4ab6ea665e8426ea406a94bf52de3c05b3a4a8bf713704eefa9328";
const published = 8443;
const management = 9000;
const profiles = ["dev", "test", "third"];
const hostPorts = [18443, 19443];
const prefix = "portfolio-id-routing-" + randomUUID().slice(0, 12);
const restriction = ["--label", "io.portfolio.identity.routing-probe=true", "--pull", "never", "--rm",
  "--read-only", "--security-opt", "no-new-privileges", "--cap-drop", "ALL", "--user", "postgres",
  "--tmpfs", "/var/lib/postgresql"];
const resources = { containers: [], networks: [] };
const [first, ...rest] = process.argv.slice(2);
const linuxRunner = first === "--github-linux";
const internalOnly = linuxRunner && rest[0] === "--internal-only";
const cidrs = linuxRunner ? (internalOnly ? rest.slice(1) : rest) : process.argv.slice(2);
const dockerArgs = linuxRunner ? ["--host", process.env.DOCKER_HOST] : ["--context", "desktop-linux"];

function docker(...args) {
  const r = spawnSync("docker", [...dockerArgs, ...args],
    { encoding: "utf8", windowsHide: true, timeout: 30_000 });
  if (r.status !== 0) {
    const detail = linuxRunner ? "" : ": " + r.stderr?.trim();
    throw new Error("Docker " + args[0] + " exited " + r.status + detail);
  }
  return r.stdout.trim();
}

function tracked(list, id) {
  if (!/^[a-f0-9]{64}$/.test(id)) throw new Error("Unrecognized ephemeral resource ID");
  list.push(id);
  return id;
}

function connect(port) {
  return new Promise(resolve => {
    const socket = createConnection(port, "127.0.0.1");
    const finish = result => { socket.destroy(); resolve(result); };
    socket.setTimeout(2000, () => finish(false));
    socket.once("error", () => finish(false));
    socket.once("connect", () => finish(true));
  });
}

function tcp(container, address, port) {
  return new Promise((resolve, reject) => {
    const script = 'timeout 3 bash -c \'exec 3<>/dev/tcp/$1/$2\' probe "$1" "$2" 2>/dev/null; ' +
      'case "$?" in 0) echo open;; 1|124) echo closed;; *) exit 2;; esac';
    const p = spawn("docker", [...dockerArgs, "exec", container,
      "bash", "-c", script, "probe", address, String(port)], { windowsHide: true });
    let output = "";
    const timer = setTimeout(() => p.kill(), 12_000);
    p.stdout.on("data", data => { output += data; });
    p.stderr.resume();
    p.once("error", reject);
    p.once("close", code => {
      clearTimeout(timer);
      const result = output.trim();
      if (code !== 0 || !["open", "closed"].includes(result)) reject(new Error("Inconclusive container TCP probe"));
      else resolve(result);
    });
  });
}

function validateTarget() {
  if (cidrs.length !== (internalOnly ? 1 : 3) || new Set(cidrs).size !== cidrs.length ||
      !cidrs.every(cidr => cidr.endsWith("/27") && isIPv4(cidr.slice(0, -3))) ||
      (process.env.BFF_INTEGRATION_ENABLED ?? "false") !== "false") {
    throw new Error("Supply the verified IPv4 /27 ranges with BFF disabled");
  }
  if (linuxRunner) {
    const { DOCKER_HOST, RUNNER_TEMP, RUNNER_ENVIRONMENT, GITHUB_ACTIONS,
      GITHUB_EVENT_NAME, GITHUB_REPOSITORY, GITHUB_REF, RUNNER_OS, RUNNER_ARCH } = process.env;
    const match = /^unix:\/\/(\/.*\/i03-2-linux\.[a-zA-Z0-9]+)\/engine\.sock$/.exec(DOCKER_HOST ?? "");
    if (process.platform !== "linux" || !RUNNER_TEMP || RUNNER_ENVIRONMENT !== "github-hosted" ||
        GITHUB_ACTIONS !== "true" || GITHUB_EVENT_NAME !== "push" || GITHUB_REF !== "refs/heads/dev" ||
        GITHUB_REPOSITORY !== "SladeSouzaSantos/portfolio-platform" || RUNNER_OS !== "Linux" || RUNNER_ARCH !== "X64" ||
        !match || dirname(resolve(match[1])) !== resolve(RUNNER_TEMP)) {
      throw new Error("Dedicated socket on the GitHub-hosted diagnostic runner required");
    }
  } else if (process.env.DOCKER_HOST ||
      docker("context", "inspect", "desktop-linux", "--format", "{{.Endpoints.docker.Host}}") !==
      "npipe:////./pipe/dockerDesktopLinuxEngine") {
    throw new Error("Local Desktop context required");
  }
}

async function run() {
  validateTarget();
  if (docker("ps", "--filter", "label=io.portfolio.identity", "--format", "{{.Names}}")) {
    throw new Error("Stop the identity lab before running the disposable probe");
  }
  const reservedPorts = internalOnly ? hostPorts.slice(0, 1) : hostPorts;
  for (const port of reservedPorts) if (await connect(port)) throw new Error("Reserved probe port in use: " + port);
  const networks = profiles.map((name, i) => tracked(resources.networks, docker("network", "create", "--driver", "bridge",
    "--label", "io.portfolio.identity.routing-probe=true", "--opt", "com.docker.network.bridge.gateway_mode_ipv4=nat",
    ...(internalOnly ? ["--internal"] : []),
    "--subnet", cidrs[i], prefix + "-" + name)));
  const clients = networks.map((id, i) => tracked(resources.containers, docker("run", "-d", ...restriction, "--network", id,
    "--name", prefix + "-" + profiles[i] + "-client",
    ...(linuxRunner && !internalOnly ? ["--add-host", "host.docker.internal:host-gateway"] : []),
    "--entrypoint", "sleep", postgresImage, "300")));
  const sites = networks.slice(0, 2).map((id, i) => {
    const hostPort = hostPorts[i];
    const server = tracked(resources.containers, docker("run", "-d", ...restriction, "--network", id,
      "--name", prefix + "-" + profiles[i] + "-server", "--publish", "127.0.0.1:" + hostPort + ":" + published,
      "--entrypoint", "bash", postgresImage, "-ec",
      'base=/var/lib/postgresql; export LC_ALL=C; ' +
      'initdb --no-sync --auth-local=trust --auth-host=reject -D "$base/unpublished" >/dev/null; ' +
      'initdb --no-sync --auth-local=trust --auth-host=reject -D "$base/published" >/dev/null; ' +
      'pg_ctl -D "$base/unpublished" -l "$base/unpublished.log" -o "-h 0.0.0.0 -k $base -p $1" -w start; ' +
      'exec postgres -D "$base/published" -h 0.0.0.0 -k "$base" -p "$2"',
      "probe", String(management), String(published)));
    const ip = docker("inspect", "--format", "{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}", server);
    const ports = JSON.parse(docker("inspect", "--format", "{{json .NetworkSettings.Ports}}", server)) ?? {};
    if (!isIPv4(ip) || Object.keys(ports).some(key => key !== published + "/tcp" && ports[key]?.length)) {
      throw new Error("Unexpected listener binding");
    }
    const effective = ports[published + "/tcp"] ?? [];
    if (internalOnly) {
      const requested = JSON.parse(docker("inspect", "--format", "{{json .HostConfig.PortBindings}}", server));
      if (JSON.stringify(requested[published + "/tcp"]) !==
          JSON.stringify([{ HostIp: "127.0.0.1", HostPort: String(hostPort) }]) ||
          docker("network", "inspect", "--format", "{{.Internal}}", id) !== "true") {
        throw new Error("Internal-only publication control not configured");
      }
    } else if (JSON.stringify(effective) !==
        JSON.stringify([{ HostIp: "127.0.0.1", HostPort: String(hostPort) }])) {
      throw new Error("Unexpected effective publication");
    }
    return { ip, hostPort, i, profile: profiles[i], hasPublishedBinding: effective.length > 0 };
  });
  for (const site of sites) {
    let ready = false;
    for (let attempt = 0; attempt < 20 && !ready; attempt++) {
      ready = (internalOnly || await connect(site.hostPort)) &&
        await tcp(clients[site.i], site.ip, published) === "open";
      if (!ready) await wait(500);
    }
    if (!ready ||
        await tcp(clients[site.i], site.ip, published) !== "open" ||
        await tcp(clients[site.i], site.ip, management) !== "open") {
      throw new Error("Positive control failed for " + site.profile);
    }
  }
  if (internalOnly) {
    const [site] = sites;
    const loopback = await connect(site.hostPort);
    console.log(JSON.stringify({ internalOnly: true, ownBridgeControls: 2, requestedBinding: true,
      effectiveBinding: site.hasPublishedBinding, loopback }));
    if (site.hasPublishedBinding || loopback) process.exitCode = 2;
    return;
  }
  console.log("positive controls 6/6; loopback bindings effective; management has no host binding");
  const hostGateway = linuxRunner ?
    docker("network", "inspect", "--format", "{{(index .IPAM.Config 0).Gateway}}", "bridge") : null;
  if (linuxRunner && !isIPv4(hostGateway)) throw new Error("Engine IPv4 host gateway unavailable");
  const results = [];
  for (const site of sites) {
    for (const [i, client] of clients.entries()) {
      if (i === site.i) continue;
      const host = docker("exec", client, "getent", "ahostsv4", "host.docker.internal").split(/\s+/)[0];
      if (!isIPv4(host)) throw new Error("Host test name did not resolve to IPv4");
      if (linuxRunner && host !== hostGateway) throw new Error("Host alias did not resolve to the Engine gateway");
      for (const [path, addr, port] of [["direct published", site.ip, published],
        ["direct management", site.ip, management], ["via host published", host, site.hostPort]]) {
        const state = await tcp(client, addr, port);
        const row = { from: profiles[i], to: site.profile, path, state };
        results.push(row);
        console.log(JSON.stringify(row));
      }
    }
  }
  const open = results.filter(r => r.state === "open").length;
  console.log(JSON.stringify({ negativeChecks: results.length, unexpectedOpen: open }));
  if (open) process.exitCode = 2;
}

try {
  await run();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  let cleanupFailed = false;
  for (const [type, ids, action, args] of [
    ["container", resources.containers, "stop", ["--time", "2"]],
    ["network", resources.networks, "rm", []],
  ]) {
    for (const id of ids) {
      try { docker(type, action, ...args, id); }
      catch (error) { console.error(error.message); cleanupFailed = true; }
    }
  }
  if (cleanupFailed) process.exitCode = 1;
  else if (resources.networks.length) console.log("ephemeral resources stopped and removed", prefix);
}
