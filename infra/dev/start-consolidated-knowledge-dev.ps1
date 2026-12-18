[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidateSet('Knowledge', 'MCP', 'AI')]
    [string] $Service,
    [switch] $CaptureStartup
)

$ErrorActionPreference = 'Stop'
$certificates = Join-Path $PSScriptRoot '.local/studio-public'
$consolidated = Join-Path $certificates 'consolidated'
$serverCa = Join-Path $certificates 'ca.crt'

function Get-PrivateFile([string] $Path) {
    $file = Get-Item -LiteralPath $Path
    if ($file.PSIsContainer -or ($file.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw "Arquivo DEV invalido: $Path"
    }
    return $file.FullName.Replace('\', '/')
}

$ca = Get-PrivateFile $serverCa
$mavenArguments = @('quarkus:dev', '-Ddebug=false', '-Dquarkus.http.host=127.0.0.1')
if ($CaptureStartup) {
    $log = (Join-Path $consolidated "$($Service.ToLowerInvariant())-startup.log").Replace('\', '/')
    $mavenArguments += @('-Dquarkus.log.file.enabled=true', "-Dquarkus.log.file.path=$log")
}
if ($Service -eq 'Knowledge') {
    if (!(Test-Path -LiteralPath 'src/main/resources/application-consolidated.properties' -PathType Leaf)) {
        throw 'Execute a tarefa a partir do checkout do Portfolio Knowledge Service.'
    }
    $env:QUARKUS_PROFILE = 'dev,consolidated'
    $env:KNOWLEDGE_TLS_CERT = Get-PrivateFile (Join-Path $consolidated 'knowledge.crt')
    $env:KNOWLEDGE_TLS_KEY = Get-PrivateFile (Join-Path $consolidated 'knowledge.key')
    $env:KNOWLEDGE_CLIENT_CA = Get-PrivateFile (Join-Path $consolidated 'client-ca.crt')
    $encodedCa = [uri]::EscapeDataString($ca)
    $env:KNOWLEDGE_PUBLIC_JDBC_URL = "jdbc:postgresql://127.0.0.1:5433/portfolio_knowledge?sslmode=verify-full&sslrootcert=$encodedCa"
    $readerFile = Get-PrivateFile (Join-Path $certificates 'reader.pass')
    $env:KNOWLEDGE_PUBLIC_DB_PASSWORD = [IO.File]::ReadAllText($readerFile).Trim()
    if (!$env:KNOWLEDGE_PUBLIC_DB_PASSWORD) { throw 'A credencial DEV do leitor esta vazia.' }
    $mavenArguments += @('-Dquarkus.flyway.migrate-at-start=false', '-Dquarkus.datasource.devservices.enabled=false')
} else {
    $client = 'knowledge-api'
    if ($Service -eq 'AI') {
        $client = 'knowledge-document-api'
        $mavenArguments += '-Dquarkus.devservices.enabled=false'
    }
    $certificate = Get-PrivateFile (Join-Path $consolidated "$($Service.ToLowerInvariant()).crt")
    $key = Get-PrivateFile (Join-Path $consolidated "$($Service.ToLowerInvariant()).key")
    $mavenArguments += @(
        "-Dquarkus.rest-client.$client.url=https://127.0.0.1:8084",
        "-Dquarkus.rest-client.$client.tls-configuration-name=knowledge",
        "-Dquarkus.tls.knowledge.trust-store.pem.certs=$ca",
        "-Dquarkus.tls.knowledge.key-store.pem.0.cert=$certificate",
        "-Dquarkus.tls.knowledge.key-store.pem.0.key=$key",
        '-Dquarkus.tls.knowledge.hostname-verification-algorithm=HTTPS'
    )
}

try {
    & mvn.cmd @mavenArguments
    if ($LASTEXITCODE -ne 0) { throw "Falha ao iniciar $Service com Maven." }
} finally {
    if ($Service -eq 'Knowledge') {
        Remove-Item Env:KNOWLEDGE_PUBLIC_DB_PASSWORD -ErrorAction SilentlyContinue
    }
}
