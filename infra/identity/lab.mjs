import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { check, prepare, profile, root, validate } from "./local.mjs";

function docker(args, variables = {}, input) {
  const proc = spawnSync("docker", ["--context", "desktop-linux", ...args], {
    cwd: root, input, encoding: "utf8", windowsHide: true, timeout: 300_000,
    env: { ...process.env, COMPOSE_DISABLE_ENV_FILE: "1", COMPOSE_REMOVE_ORPHANS: "0", ...variables },
  });
  if (proc.status !== 0) {
    throw new Error("DOCKER_" + args[0].toUpperCase() + "_FAILED_" + proc.status);
  }
  return proc.stdout.trim();
}

function compose(lab, ...args) {
  return docker(["compose", "--project-name", lab.project, "--file", "compose.yaml", ...args], {
    LAB_OWNER: lab.owner, LAB_PROFILE: lab.name, LAB_HTTPS_PORT: String(lab.https), LAB_PG_PORT: String(lab.pg),
  });
}

function resources(lab) {
  const names = ["keycloak", "session-db", "idp-db"];
  const state = {};
  for (const [type, allowed] of [
    ["container", names.map(name => lab.project + "-" + name + "-1")],
    ["volume", ["idp-data", "session-data"].map(n => lab.project + "_" + n)],
    ["network", ["web", "session", "idp"].map(n => lab.project + "_" + n)],
  ]) {
    const fmt = type === "container" ? "{{.Names}}" : "{{.Name}}";
    const list = ["name=" + lab.project, "label=com.docker.compose.project=" + lab.project]
      .map(filter => docker([type, "ls", ...(type === "container" ? ["-a"] : []),
        "--filter", filter, "--format",
        fmt + '|{{.Label "com.docker.compose.project"}}|{{.Label "io.portfolio.identity"}}'])).join("\n");
    for (const line of list.split(/\r?\n/)) {
      const [name, project, owner] = line.split("|");
      if (project !== lab.project && !allowed.includes(name)) continue;
      check(lab.owner && allowed.includes(name) && project === lab.project && owner === lab.owner, "RESOURCE_COLLISION_" + type);
      if (type === "container") state[names[allowed.indexOf(name)]] = name;
    }
  }
  for (const [service, name] of Object.entries(state)) {
    const raw = docker(["inspect", "--type", "container", "--format",
      "{{json .State.Status}}|{{json .State.Health.Status}}|{{json .NetworkSettings.Ports}}|{{json .NetworkSettings.Networks}}|{{json .Mounts}}|{{json .Config.Image}}|{{json .Id}}", name]);
    const [status, health, ports, networks, mounts, image, id] = raw.split("|").map(v => JSON.parse(v));
    state[service] = { status, health, ports, networks, mounts, image, id };
  }
  return state;
}

async function available(port) {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", () => reject(new Error("PORT_BUSY_" + port)));
    server.listen(port, "127.0.0.1", () => server.close(resolve));
  });
}

async function run(command, lab) {
  if (command === "up" && !existsSync(lab.dir)) resources(lab);
  prepare(lab, command === "up");
  const before = resources(lab);
  if (command === "stop") {
    check(Object.keys(before).length > 0, "NO_LAB_CONTAINERS");
    compose(lab, "stop");
    console.log(lab.name, "STOPPED");
    return;
  }
  validate(lab);
  const model = JSON.parse(compose(lab, "config", "--format", "json"));
  check(Object.keys(model.services).length === 3, "INVALID_MODEL");
  for (const [service, config] of Object.entries(model.services)) {
    check(/@sha256:[a-f0-9]{64}$/.test(config.image) && config.labels["io.portfolio.identity"] === lab.owner,
      "UNPINNED_SERVICE");
    if (before[service]) check(before[service].image === config.image, "IMAGE_DRIFT");
  }
  if (command === "up") {
    if (before.keycloak?.status !== "running") await available(lab.https);
    if (before["session-db"]?.status !== "running") await available(lab.pg);
    compose(lab, "up", "--detach", "--no-recreate", "--wait", "--wait-timeout", "220");
  }
  const state = resources(lab);
  for (const [service, config] of Object.entries(model.services)) {
    const item = state[service];
    check(item?.status === "running" && item.health === "healthy", "UNHEALTHY_" + service);
    check(item.image === config.image, "UNEXPECTED_IMAGE");
    const actual = Object.entries(item.ports).flatMap(([port, binds]) =>
      (binds ?? []).map(b => b.HostIp + ":" + b.HostPort + "/" + port));
    const expected = service === "keycloak" ? ["127.0.0.1:" + lab.https + "/8443/tcp"] :
      service === "session-db" ? ["127.0.0.1:" + lab.pg + "/5432/tcp"] : [];
    check(JSON.stringify(actual) === JSON.stringify(expected), "BAD_PORT_BINDING");
    const networks = Object.keys(config.networks).map(n => lab.project + "_" + n);
    check(Object.keys(item.networks).sort().join() === networks.sort().join(), "NETWORK_DRIFT");
    if (service !== "keycloak") {
      const data = item.mounts.find(m => m.Destination === "/var/lib/postgresql");
      check(data?.Name === lab.project + "_" + service.replace("-db", "-data"), "VOLUME_DRIFT");
    }
  }
  console.log(lab.name, "HEALTHY", "ports", lab.https, lab.pg, "networks/volumes/images OK");
  return { ...lab, state, docker };
}

try {
  const [command, name, ...extra] = process.argv.slice(2);
  check(extra.length === 0 && ["up", "verify", "stop", "probe"].includes(command), "USAGE");
  check(command === "stop" || (process.env.BFF_INTEGRATION_ENABLED ?? "false") === "false", "BFF_MUST_BE_DISABLED");
  check(["verify", "probe"].includes(command) ? !name : ["dev", "test"].includes(name), "INVALID_PROFILE");
  // I-03.2: a foreign bridge and Windows share the same source at the proxy.
  // Keep the stacks offline pending review of docs/integration/evidence/i03-2.md.
  check(command === "stop" || command === "probe", "ISOLATION_REVIEW_REQUIRED");
  check(!process.env.DOCKER_HOST && !process.env.COMPOSE_FILE && !process.env.COMPOSE_PROFILES, "UNEXPECTED_DOCKER_ENV");
  check(docker(["context", "inspect", "desktop-linux", "--format", "{{.Endpoints.docker.Host}}"]) ===
    "npipe:////./pipe/dockerDesktopLinuxEngine", "LOCAL_PIPE_REQUIRED");
  check(docker(["version", "--format", "{{.Server.Os}}/{{.Server.Arch}}"]) === "linux/amd64", "LOCAL_ENGINE_REQUIRED");
  console.log("Compose", docker(["compose", "version", "--short"]));
  if (command === "probe") {
    const { probe } = await import("./probe.mjs");
    await probe(docker);
  } else if (command === "verify") {
    const { verify } = await import("./verify.mjs");
    await verify(await run(command, profile("dev")), await run(command, profile("test")));
  } else {
    await run(command, profile(name));
  }
} catch (error) {
  // Never print response bodies, request URLs, assertions with actual values or subprocess arguments.
  console.error(/^[A-Z0-9_-]+$/.test(error.message) ? error.message : error.code ?? "LAB_FAILED");
  process.exitCode = 1;
}
