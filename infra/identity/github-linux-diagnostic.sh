#!/usr/bin/env bash
set -euo pipefail

if [[ ${GITHUB_ACTIONS:-} != true || ${RUNNER_ENVIRONMENT:-} != github-hosted ||
      ${GITHUB_EVENT_NAME:-} != push || ${GITHUB_REF:-} != refs/heads/dev ||
      ${GITHUB_REPOSITORY:-} != SladeSouzaSantos/portfolio-platform ||
      ${RUNNER_OS:-} != Linux || ${RUNNER_ARCH:-} != X64 ||
      ${BFF_INTEGRATION_ENABLED:-} != false ]]; then
    echo "This diagnostic requires a push to dev in the project repository on a GitHub-hosted Linux runner." >&2
    exit 1
fi

readonly engine_version=29.10.1
readonly package_version="5:$engine_version-1~ubuntu.24.04~noble"
readonly unit=portfolio-i03-2-probe
readonly image=docker.io/library/postgres:18.7@sha256:64c8b0d31e4ab6ea665e8426ea406a94bf52de3c05b3a4a8bf713704eefa9328
readonly -a cidrs=(10.246.120.0/27 10.246.120.32/27 10.246.120.64/27)
work=$(mktemp -d "$RUNNER_TEMP/i03-2-linux.XXXXXX")
chmod 755 "$work"
readonly config="$work/daemon.json"
readonly bin="$work/engine/usr/bin"
export DOCKER_HOST="unix://$work/engine.sock"
export DOCKER_CONFIG="$work/client"
unset DOCKER_CONTEXT DOCKER_TLS_VERIFY DOCKER_CERT_PATH DOCKER_API_VERSION
mkdir -m 700 "$DOCKER_CONFIG"

custom_daemon_started=false
keyring=""
cleanup() {
    local status=$? cleanup_failed=0
    if [[ $custom_daemon_started == true ]]; then
        sudo systemctl stop "$unit.service" || cleanup_failed=1
    fi
    if [[ -n $keyring ]]; then
        sudo rm -f -- "$keyring" || cleanup_failed=1
    fi
    if [[ $cleanup_failed != 0 ]]; then
        echo "Could not clean up the hosted runner diagnostic." >&2
        exit 1
    fi
    exit "$status"
}
trap cleanup EXIT

# Download only the signed, exact-version Engine packages. Leave runner packages installed.
mkdir "$work/packages"
curl --fail --silent --show-error --proto '=https' --retry 2 \
    https://download.docker.com/linux/ubuntu/gpg --output "$work/docker.asc"
keyring=$(sudo mktemp --suffix=.asc /run/i03-2-docker.XXXXXX)
sudo install -m 0644 "$work/docker.asc" "$keyring"
cat > "$work/docker.sources" <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: noble
Components: stable
Architectures: amd64
Signed-By: $keyring
EOF
apt_source=(-o "Dir::Etc::sourcelist=$work/docker.sources"
    -o "Dir::Etc::sourceparts=-" -o "APT::Get::List-Cleanup=0")
sudo apt-get "${apt_source[@]}" update -qq
(
    cd "$work/packages"
    apt-get "${apt_source[@]}" download "docker-ce=$package_version" "docker-ce-cli=$package_version"
)
for deb in "$work/packages/"*.deb; do
    dpkg-deb --extract "$deb" "$work/engine"
done
export PATH="$bin:$PATH"
node --version

# The disposable daemon must be the only Docker daemon creating rules on this VM.
sudo systemctl stop docker.socket docker.service

start_daemon() {
    local mode=$1 pid config_argument version backend
    jq -n --argjson direct "$mode" --arg host "$DOCKER_HOST" --arg root "$work" '{
        "allow-direct-routing": $direct,
        "userland-proxy": false,
        "firewall-backend": "iptables",
        "hosts": [$host],
        "data-root": ($root + "/data"),
        "exec-root": ($root + "/exec"),
        "pidfile": ($root + "/dockerd.pid")
    }' > "$config"
    sudo "$bin/dockerd" --validate --config-file "$config"
    custom_daemon_started=true
    sudo systemd-run --quiet --collect --unit "$unit" --service-type=notify \
        --property=Delegate=yes --property=TimeoutStartSec=45s --property=TimeoutStopSec=45s \
        --setenv="PATH=$PATH" "$bin/dockerd" --config-file "$config"
    version=$(docker version --format '{{.Server.Version}}')
    backend=$(docker info --format '{{json .FirewallBackend}}' | jq -er '.Driver')
    [[ $version == "$engine_version" && $backend == iptables ]]
    pid=$(systemctl show --property=MainPID --value "$unit.service")
    [[ $pid =~ ^[1-9][0-9]*$ ]]
    config_argument=$(sudo cat "/proc/$pid/cmdline" | tr '\0' '\n' | grep -F -x -- "$config")
    [[ $config_argument == "$config" ]]
    jq -e --argjson expected "$mode" \
        '."allow-direct-routing" == $expected and ."userland-proxy" == false and ."firewall-backend" == "iptables"' \
        "$config" >/dev/null
    printf 'Docker Engine %s, backend iptables, allow-direct-routing=%s\n' "$version" "$mode"
}

check_cidrs() {
    # Compare with all explicit IPv4 routes in the runner, including Docker bridges.
    ip -j -4 route show table all | node --input-type=module -e '
        import { readFileSync } from "node:fs";
        const routes = JSON.parse(readFileSync(0, "utf8"));
        function range(value) {
            const [ip, prefix = 32] = value.split("/");
            const address = ip.split(".").reduce((sum, part) => sum * 256 + Number(part), 0);
            const size = 2 ** (32 - Number(prefix));
            const start = Math.floor(address / size) * size;
            return [start, start + size - 1];
        }
        const ranges = routes.map(route => route.dst)
            .filter(dst => dst && dst !== "default" && dst !== "0.0.0.0/0").map(range);
        for (const cidr of process.argv.slice(1)) {
            const [start, end] = range(cidr);
            if (ranges.some(([first, last]) => first <= end && last >= start)) {
                throw new Error("Fixture subnet overlaps a route in the hosted runner");
            }
            ranges.push([start, end]);
        }
    ' "${cidrs[@]}"
}

record_probe() {
    local header=$1 output=$2
    {
        printf '### %s\n\n' "$header"
        printf '```text\n'
        cat "$output"
        printf '```\n\n'
    } >> "$GITHUB_STEP_SUMMARY"
    cat "$output"
}

isolation_result() {
    local value=$1 output=$2 status=0
    check_cidrs
    node infra/identity/routing-probe.mjs --github-linux "${cidrs[@]}" > "$output" 2>&1 || status=$?
    record_probe "Bridge NAT · allow-direct-routing=$value" "$output"
    if [[ $status != 0 && $status != 2 ]]; then
        echo "NAT sample is inconclusive." >&2
        exit "$status"
    fi
    # Exit 2 is a complete observation with at least one unexpected TCP connection.
    # Both arms must be observed before evaluating the candidate value.
    nat_status=$status
}

start_daemon true
docker pull "$image"
isolation_result true "$work/nat-true.txt"
sudo systemctl stop "$unit.service"
custom_daemon_started=false

start_daemon false
isolation_result false "$work/nat-false.txt"
candidate_status=$nat_status

check_cidrs
internal_status=0
node infra/identity/routing-probe.mjs --github-linux --internal-only "${cidrs[0]}" \
    > "$work/internal.txt" 2>&1 || internal_status=$?
record_probe "Bridge exclusivamente interna · allow-direct-routing=false" "$work/internal.txt"
if [[ $internal_status != 0 ]]; then
    echo "Internal-only publication control did not match the expected result." >&2
    exit "$internal_status"
fi
if [[ $candidate_status != 0 ]]; then
    echo "The false setting did not satisfy the network isolation criterion." >&2
    exit "$candidate_status"
fi
echo "Linux fixture met the network criteria. The identity lab remains blocked pending review."
