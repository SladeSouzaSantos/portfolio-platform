[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidateSet('Prepare', 'Knowledge', 'Studio')]
    [string] $Mode,
    [string] $KnowledgeRepository,
    [string] $OpenSsl
)

$ErrorActionPreference = 'Stop'
$workspace = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).ProviderPath
$local = Join-Path $PSScriptRoot '.local/studio-public'
$revision = 'd57bec0d1f6c067de8b440b090c3bb4b4e8aed14'
$authFlags = @('-Dquarkus.http.auth.basic=false','-Dquarkus.security.users.embedded.enabled=false')
$buildArguments = @('-o','-B','-ntp','-DskipTests','-Dquarkus.profile=dev',
    '-Dquarkus.datasource.devservices.enabled=false','-Dquarkus.flyway.migrate-at-start=false',
    '-Dknowledge.public-projects-api.enabled=true','-Dknowledge.local-api.enabled=false',
    '-Dknowledge.admin-api.enabled=false') + $authFlags + 'package'
$utf8 = [Text.UTF8Encoding]::new($false)
$sha = [Security.Cryptography.SHA256]::Create()
try {
    $buildInput = (@($revision) + $buildArguments) -join [char]10
    $digest = $sha.ComputeHash($utf8.GetBytes($buildInput))
    $buildKey = [BitConverter]::ToString($digest).Replace('-','').Substring(0,16).ToLowerInvariant()
} finally { $sha.Dispose() }
$source = Join-Path $local "java-$buildKey"
$jar = Join-Path $source 'target/quarkus-app/quarkus-run.jar'
$buildReady = Join-Path $source '.build-ready'
$ca = Join-Path $local 'ca.crt'
$identity = [Security.Principal.WindowsIdentity]::GetCurrent().User

function Invoke-Tool([string] $Program, [string[]] $Arguments) {
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Program terminou com codigo $LASTEXITCODE" }
}

function Assert-PrivateDirectory {
    if (!(Test-Path -LiteralPath $local -PathType Container)) { throw 'Execute Prepare antes de iniciar o Studio.' }
    $directory = Get-Item -LiteralPath $local -Force
    if ($directory.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Diretorio privado aponta para outro destino.' }
    $acl = Get-Acl -LiteralPath $local
    $rules = @($acl.GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier]))
    if (!$acl.AreAccessRulesProtected -or $rules.Count -ne 1 -or $rules[0].IdentityReference.Value -ne $identity.Value -or
        $rules[0].AccessControlType -ne [Security.AccessControl.AccessControlType]::Allow) {
        throw 'O diretorio do Studio requer ACL exclusiva do usuario atual.'
    }
}

if ($Mode -eq 'Prepare') {
    if (!$KnowledgeRepository) { throw 'Informe -KnowledgeRepository com o checkout local do Knowledge Service.' }
    $repository = (Resolve-Path -LiteralPath $KnowledgeRepository).ProviderPath
    if (!(Test-Path -LiteralPath $local)) {
        New-Item -ItemType Directory -Path $local -Force | Out-Null
        $acl = Get-Acl -LiteralPath $local
        $acl.SetAccessRuleProtection($true, $false)
        $acl.SetAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
            $identity, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow'))
        Set-Acl -LiteralPath $local -AclObject $acl
    }
    Assert-PrivateDirectory
    if (!$OpenSsl) {
        $command = Get-Command openssl.exe -ErrorAction SilentlyContinue
        $OpenSsl = if ($command) { $command.Source } else { 'C:/Program Files/Git/usr/bin/openssl.exe' }
    }
    if (!(Test-Path -LiteralPath $OpenSsl -PathType Leaf)) { throw 'Informe -OpenSsl com o executavel instalado.' }

    Push-Location -LiteralPath $local
    try {
        $material = @('ca.crt', 'ca.key', 'java.crt', 'java.key', 'postgres.crt', 'postgres.key')
        $present = @($material | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf })
        if ($present.Count -eq 0) {
            [IO.File]::WriteAllLines((Join-Path $local 'leaf.ext'), @(
                'basicConstraints=critical,CA:FALSE', 'keyUsage=critical,digitalSignature,keyEncipherment',
                'extendedKeyUsage=serverAuth', 'subjectAltName=IP:127.0.0.1'), $utf8)
            Invoke-Tool $OpenSsl @('req','-x509','-newkey','rsa:2048','-nodes','-days','90','-subj','/CN=Knowledge-Studio-DEV-CA',
                '-addext','basicConstraints=critical,CA:TRUE','-addext','keyUsage=critical,keyCertSign,cRLSign','-keyout','ca.key','-out','ca.crt')
            foreach ($service in 'java', 'postgres') {
                Invoke-Tool $OpenSsl @('req','-new','-newkey','rsa:2048','-nodes','-subj','/CN=127.0.0.1',
                    '-keyout',"$service.key",'-out',"$service.csr")
                Invoke-Tool $OpenSsl @('x509','-req','-in',"$service.csr",'-CA','ca.crt','-CAkey','ca.key',
                    '-CAcreateserial','-days','60','-extfile','leaf.ext','-out',"$service.crt")
            }
        } elseif ($present.Count -ne $material.Count) {
            throw 'Material TLS incompleto. Revise o conjunto local antes de repetir Prepare.'
        }
        Invoke-Tool $OpenSsl @('verify','-CAfile','ca.crt','-verify_ip','127.0.0.1','java.crt','postgres.crt')
    } finally { Pop-Location }

    $buildLock = [IO.File]::Open((Join-Path $local "build-$buildKey.lock"), 'OpenOrCreate', 'ReadWrite', 'None')
    try {
        if (!(Test-Path -LiteralPath $buildReady -PathType Leaf) -or !(Test-Path -LiteralPath $jar -PathType Leaf)) {
            if (Test-Path -LiteralPath $buildReady -PathType Leaf) { Remove-Item -LiteralPath $buildReady }
            $sourceReady = Join-Path $source '.source-ready'
            if (!(Test-Path -LiteralPath $sourceReady -PathType Leaf)) {
                $archive = Join-Path $local "knowledge-source-$buildKey.zip"
                Invoke-Tool git @('-C',$repository,'archive','--format=zip',"--output=$archive",$revision)
                Expand-Archive -LiteralPath $archive -DestinationPath $source -Force
                New-Item -ItemType File -Path $sourceReady | Out-Null
            }
            Push-Location -LiteralPath $source
            try { Invoke-Tool mvn.cmd $buildArguments } finally { Pop-Location }
            if (!(Test-Path -LiteralPath $jar -PathType Leaf)) { throw 'O build nao gerou o pacote Quarkus.' }
            New-Item -ItemType File -Path $buildReady -Force | Out-Null
        }
    } finally { $buildLock.Dispose() }
    Write-Output 'Pacote DEV e material TLS local prontos. Prepare nao acessa o PostgreSQL.'
    return
}

Assert-PrivateDirectory
if (!(Test-Path -LiteralPath $ca -PathType Leaf)) { throw 'Execute Prepare antes de iniciar o Studio.' }

if ($Mode -eq 'Studio') {
    $envFile = Join-Path $workspace '.env.local'
    if (!(Test-Path -LiteralPath $envFile -PathType Leaf)) { throw 'Configure .env.local para o Studio DEV.' }
    $settings = @{
        BFF_ENV = 'dev'; BFF_INTEGRATION_ENABLED = 'false'; BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED = 'true'
    }
    foreach ($entry in $settings.GetEnumerator()) {
        $assignment = @((Get-Content -LiteralPath $envFile) -cmatch ('^\s*' + $entry.Key + '\s*='))
        $expected = '^\s*' + $entry.Key + '\s*=\s*' + [regex]::Escape($entry.Value) + '\s*(?:#.*)?$'
        $inherited = [Environment]::GetEnvironmentVariable($entry.Key)
        if ($assignment.Count -ne 1 -or $assignment[0] -cnotmatch $expected -or
            ($null -ne $inherited -and $inherited -cne $entry.Value)) {
            throw "Revise $($entry.Key) em .env.local e no ambiente do processo."
        }
    }
    $origin = @((Get-Content -LiteralPath $envFile) -cmatch '^\s*KNOWLEDGE_SERVICE_BASE_URL\s*=')
    $loopback = '^\s*KNOWLEDGE_SERVICE_BASE_URL\s*=\s*(https://127\.0\.0\.1:(?:8084|8444))\s*(?:#.*)?$'
    if ($origin.Count -ne 1) {
        throw 'Revise a origem HTTPS local do Knowledge em .env.local.'
    }
    $destination = [regex]::Match($origin[0], $loopback)
    if (!$destination.Success -or
        ($env:KNOWLEDGE_SERVICE_BASE_URL -and $env:KNOWLEDGE_SERVICE_BASE_URL -cne $destination.Groups[1].Value)) {
        throw 'A origem do Knowledge herdada diverge de .env.local.'
    }
    if ($env:NODE_TLS_REJECT_UNAUTHORIZED -eq '0') { throw 'O Studio requer validacao TLS no Node.' }
    $previousCA = $env:NODE_EXTRA_CA_CERTS
    Push-Location -LiteralPath $workspace
    try {
        $env:NODE_EXTRA_CA_CERTS = $ca
        Invoke-Tool npm.cmd @('run','dev','--','--hostname','127.0.0.1')
    } finally {
        $env:NODE_EXTRA_CA_CERTS = $previousCA
        Pop-Location
    }
    return
}

foreach ($name in 'JAVA_TOOL_OPTIONS','JDK_JAVA_OPTIONS','_JAVA_OPTIONS','QUARKUS_CONFIG_LOCATIONS','SMALLRYE_CONFIG_LOCATIONS') {
    if ([Environment]::GetEnvironmentVariable($name)) { throw "Inicie o leitor DEV sem a variavel herdada $name." }
}

foreach ($file in @($buildReady, $jar, (Join-Path $local 'java.crt'), (Join-Path $local 'java.key'), (Join-Path $local 'reader.pass'))) {
    if (!(Test-Path -LiteralPath $file -PathType Leaf)) { throw 'Execute Prepare para a configuracao atual e confira a credencial do leitor DEV.' }
}

$jdbcCA = [uri]::EscapeDataString($ca.Replace('\','/'))
$cert = (Join-Path $local 'java.crt').Replace('\','/')
$key = (Join-Path $local 'java.key').Replace('\','/')
$flags = @(
    '-Dquarkus.profile=dev','-Dquarkus.datasource.devservices.enabled=false','-Dquarkus.flyway.active=false',
    '-Dquarkus.flyway.migrate-at-start=false','-Dquarkus.flyway.clean-disabled=true','-Dquarkus.hibernate-orm.schema-management.strategy=none',
    "-Dquarkus.datasource.jdbc.url=jdbc:postgresql://127.0.0.1:5433/portfolio_knowledge?sslmode=verify-full&sslrootcert=$jdbcCA",
    '-Dquarkus.datasource.username=knowledge_studio_reader',
    '-Dknowledge.public-projects-api.enabled=true','-Dknowledge.local-api.enabled=false','-Dknowledge.admin-api.enabled=false',
    '-Dquarkus.security.users.embedded.users.admin=disabled-in-public-reader',
    '-Dquarkus.http.host=127.0.0.1','-Dquarkus.http.ssl-port=8444','-Dquarkus.http.insecure-requests=disabled',
    "-Dquarkus.http.ssl.certificate.files=$cert","-Dquarkus.http.ssl.certificate.key-files=$key",
    '-Dquarkus.http.auth.permission.public-projects.paths=/api/v1/public/projects',
    '-Dquarkus.http.auth.permission.public-projects.methods=GET','-Dquarkus.http.auth.permission.public-projects.policy=permit',
    '-Dquarkus.http.auth.permission.default-deny.paths=/*','-Dquarkus.http.auth.permission.default-deny.policy=deny'
) + $authFlags

$inheritedJava = @(Get-ChildItem Env: | Where-Object Name -Match '^(QUARKUS_|KNOWLEDGE_)')
Push-Location -LiteralPath $local
try {
    foreach ($entry in $inheritedJava) { Remove-Item -LiteralPath ('Env:' + $entry.Name) }
    $env:QUARKUS_DATASOURCE_PASSWORD = [IO.File]::ReadAllText((Join-Path $local 'reader.pass'), $utf8).Trim()
    if (!$env:QUARKUS_DATASOURCE_PASSWORD) { throw 'A credencial do leitor DEV esta vazia.' }
    Invoke-Tool java (@($flags) + @('-jar', $jar))
} finally {
    Remove-Item -LiteralPath 'Env:QUARKUS_DATASOURCE_PASSWORD' -ErrorAction SilentlyContinue
    foreach ($entry in $inheritedJava) { [Environment]::SetEnvironmentVariable($entry.Name, $entry.Value) }
    Pop-Location
}
