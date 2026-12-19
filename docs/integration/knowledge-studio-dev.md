# Knowledge Studio em DEV

A consulta do visitante usa o BFF de mesma origem para os GET públicos autorizados no Knowledge Service, em HTTPS, com verificação da CA. A demonstração padrão funciona sem o backend. [Contratos públicos](contracts/knowledge-service.md#adapter-bff-público).

No DEV consolidado, inicie os três backends pela tarefa **Portfolio: Iniciar Backends**, execute `yarn dev` e abra o [Knowledge Studio local](http://127.0.0.1:3000/portfolio-knowledge-service). Projetos, Experiências, Formação, Cursos e Competências usam as projeções aprovadas. A aba **Fontes e evidências** consulta a V11 e exibe “Nenhuma fonte foi publicada.” porque o catálogo público está vazio por decisão de privacidade. Os opt-ins ficam na configuração local do perfil `consolidated` e no `.env.local` do Next, com `BFF_INTEGRATION_ENABLED=false`. [Ativação de Fontes e evidências](evidence/i07-public-sources-dev.md) · [Ativação de Cursos e Competências](evidence/i07-public-learning-dev.md).

## Preparar o Knowledge descartável

Use Java 25, Maven, Docker e OpenSSL já instalados. Abra o PowerShell na raiz do Portfolio Platform. Defina `$knowledgeRepo` com o caminho do checkout do Knowledge e confirme que o commit fixado está presente. Execute o ensaio com um diretório privado em `infra/identity/.local/` e portas livres em loopback. Isso permite repetir a leitura sem apontar para bases persistentes.

```powershell
$revision = 'd57bec0d1f6c067de8b440b090c3bb4b4e8aed14'
$workspace = (Get-Location).Path
$tag = 'studio-dev-' + [Guid]::NewGuid().ToString('N').Substring(0, 10)
$lab = Join-Path $workspace "infra/identity/.local/$tag"
$null = New-Item -ItemType Directory -Path $lab -Force
$identity = [Security.Principal.WindowsIdentity]::GetCurrent().User
$acl = Get-Acl -LiteralPath $lab
$acl.SetAccessRuleProtection($true, $false)
$acl.SetAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
  $identity, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow'))
Set-Acl -LiteralPath $lab -AclObject $acl
git -C $knowledgeRepo archive --format=zip "--output=$lab/source.zip" $revision
Expand-Archive -LiteralPath "$lab/source.zip" -DestinationPath "$lab/java"
Push-Location "$lab/java"
mvn.cmd -o -B -ntp '-DskipTests' '-Dquarkus.profile=dev' '-Dquarkus.datasource.devservices.enabled=false' '-Dknowledge.public-projects-api.enabled=true' '-Dknowledge.local-api.enabled=false' '-Dknowledge.admin-api.enabled=false' package
Pop-Location
```

Gere uma CA temporária e certificados distintos para Java e PostgreSQL, com SAN de IP `127.0.0.1`. O arquivo de extensão é usado nos dois certificados. Defina `$openssl` com o executável instalado, ou use `openssl` se estiver no PATH. [TLS do Quarkus](https://quarkus.io/guides/http-reference#ssl).

```powershell
Push-Location $lab
@'
basicConstraints=critical,CA:FALSE
extendedKeyUsage=serverAuth
subjectAltName=IP:127.0.0.1
'@ | Set-Content -Encoding ASCII leaf.ext
& $openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj '/CN=Studio DEV CA' -addext 'basicConstraints=critical,CA:TRUE' -keyout ca.key -out ca.crt
foreach ($service in 'java', 'pg') {
  & $openssl req -new -newkey rsa:2048 -nodes -subj '/CN=127.0.0.1' -keyout "$service.key" -out "$service.csr"
  & $openssl x509 -req -in "$service.csr" -CA ca.crt -CAkey ca.key -CAcreateserial -days 1 -extfile leaf.ext -out "$service.crt"
  & $openssl verify -CAfile ca.crt -verify_ip 127.0.0.1 "$service.crt"
}
Pop-Location
```

Use a [fixture sintética](../../tests/integration/knowledge-studio-dev-fixture.sql) em um PostgreSQL descartável `studio_catalog`, com TLS e SCRAM. O ensaio reutiliza a imagem já disponível por digest. Pare se o digest local não estiver disponível ou se `docker port` indicar uma interface diferente de loopback. O bind abaixo contém somente arquivos do PostgreSQL do ensaio. [Verificação TLS no JDBC](https://jdbc.postgresql.org/documentation/ssl/).

```powershell
$pg = (New-Item -ItemType Directory -Path "$lab/pg").FullName
Copy-Item -LiteralPath "$lab/pg.key","$lab/pg.crt" -Destination $pg
Copy-Item -LiteralPath "$workspace/tests/integration/knowledge-studio-dev-fixture.sql" -Destination "$pg/seed.sql"
@('local all all trust', 'hostnossl all all all reject', 'hostssl all all all scram-sha-256') |
  Set-Content -Encoding ASCII "$pg/pg_hba.conf"
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$bytes = New-Object byte[] 36
try {
  foreach ($file in 'owner.pass', 'reader.pass') {
    $rng.GetBytes($bytes)
    [IO.File]::WriteAllText((Join-Path $pg $file), [Convert]::ToBase64String($bytes))
  }
} finally { $rng.Dispose() }
$image = 'docker.io/library/postgres:18.7@sha256:64c8b0d31e4ab6ea665e8426ea406a94bf52de3c05b3a4a8bf713704eefa9328'
docker image inspect $image --format '{{.Id}}'
$network = docker network create --label "io.portfolio.studio-dev=$tag" $tag
$bootstrap = 'mkdir -p /var/lib/postgresql/tls && cp /fixture/pg.key /fixture/pg.crt /fixture/pg_hba.conf /var/lib/postgresql/tls/ && chown -R postgres:postgres /var/lib/postgresql/tls && chmod 600 /var/lib/postgresql/tls/pg.key && exec docker-entrypoint.sh postgres -c ssl=on -c ssl_cert_file=/var/lib/postgresql/tls/pg.crt -c ssl_key_file=/var/lib/postgresql/tls/pg.key -c hba_file=/var/lib/postgresql/tls/pg_hba.conf'
$db = docker run --detach --rm --pull never --name $tag --network $network --security-opt no-new-privileges --tmpfs '/var/lib/postgresql:rw,mode=1777' --publish '127.0.0.1::5432' --mount "type=bind,source=$pg,target=/fixture,readonly" --env 'POSTGRES_PASSWORD_FILE=/fixture/owner.pass' --env 'POSTGRES_DB=studio_catalog' --entrypoint sh $image -ec $bootstrap
docker port $db 5432/tcp
docker exec $db pg_isready -h 127.0.0.1 -d studio_catalog -U postgres
```

Depois que o banco aceitar conexões, aplique a lista explícita de arquivos estruturais V1 e V3–V7 e a fixture. Defina `$pgPort` com a porta retornada por `docker port`. O seed V2 fica fora do ensaio, inclusive se for movido para o diretório de migrações em outra revisão.

```powershell
$structuralMigrations = @(
  'V1__create_knowledge_schema.sql',
  'V3__admin_vocabulary_and_audit.sql',
  'V4__admin_academic_management.sql',
  'V5__admin_professional_management.sql',
  'V6__project_source_type.sql',
  'V7__project_portfolio_publication.sql'
)
foreach ($file in $structuralMigrations) {
  $migration = Join-Path "$lab/java/src/main/resources/db/migration" $file
  $target = '/tmp/' + $file
  docker cp $migration "${db}:$target"
  if ($LASTEXITCODE -ne 0) { throw 'Falha na cópia da migration' }
  docker exec $db psql -qX -U postgres -d studio_catalog -v ON_ERROR_STOP=1 -f $target
  if ($LASTEXITCODE -ne 0) { throw 'Falha na migration descartável' }
}
docker exec $db psql -qX -U postgres -d studio_catalog -v ON_ERROR_STOP=1 -f /fixture/seed.sql
```

Inicie o JAR na mesma sessão. A porta HTTPS é atribuída pelo sistema e aparece no log de startup. Use uma sessão limpa de configurações herdadas do Knowledge e confira a URL JDBC antes de iniciar. O papel do Java pode ler apenas as três colunas usadas pelo endpoint. [Permissões HTTP do Quarkus](https://quarkus.io/guides/security-authorize-web-endpoints-reference).

```powershell
$jdbcCA = [uri]::EscapeDataString((Join-Path $lab 'ca.crt').Replace('\', '/'))
$cert = (Join-Path $lab 'java.crt').Replace('\', '/')
$key = (Join-Path $lab 'java.key').Replace('\', '/')
$env:QUARKUS_DATASOURCE_PASSWORD = [IO.File]::ReadAllText((Join-Path $pg 'reader.pass'))
$flags = @(
  '-Dquarkus.profile=dev', '-Dquarkus.datasource.devservices.enabled=false',
  '-Dquarkus.flyway.migrate-at-start=false', '-Dquarkus.hibernate-orm.schema-management.strategy=none',
  "-Dquarkus.datasource.jdbc.url=jdbc:postgresql://127.0.0.1:$pgPort/studio_catalog?sslmode=verify-full&sslrootcert=$jdbcCA",
  '-Dquarkus.datasource.username=studio_reader',
  '-Dknowledge.public-projects-api.enabled=true', '-Dknowledge.local-api.enabled=false', '-Dknowledge.admin-api.enabled=false',
  '-Dquarkus.http.auth.basic=false', '-Dquarkus.security.users.embedded.enabled=false',
  '-Dquarkus.security.users.embedded.users.admin=disabled-in-probe',
  '-Dquarkus.http.host=127.0.0.1', '-Dquarkus.http.ssl-port=0', '-Dquarkus.http.insecure-requests=disabled',
  "-Dquarkus.http.ssl.certificate.files=$cert", "-Dquarkus.http.ssl.certificate.key-files=$key",
  '-Dquarkus.http.auth.permission.public-projects.paths=/api/v1/public/projects',
  '-Dquarkus.http.auth.permission.public-projects.methods=GET', '-Dquarkus.http.auth.permission.public-projects.policy=permit',
  '-Dquarkus.http.auth.permission.default-deny.paths=/*', '-Dquarkus.http.auth.permission.default-deny.policy=deny'
)
try { java @flags -jar "$lab/java/target/quarkus-app/quarkus-run.jar" }
finally { Remove-Item Env:QUARKUS_DATASOURCE_PASSWORD }
```

## Visualizar a lista

Em outro terminal, na raiz do Portfolio Platform, use a origem HTTPS mostrada pelo Java em `$origemHttpsDoKnowledge` e o caminho absoluto da CA em `$caminhoDaCA`. Se já houver um Next dev aberto neste checkout, reinicie-o com o ambiente configurado.

```powershell
$env:BFF_ENV = 'dev'
$env:BFF_INTEGRATION_ENABLED = 'false'
$env:BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED = 'true'
$env:KNOWLEDGE_SERVICE_BASE_URL = $origemHttpsDoKnowledge
$env:NODE_EXTRA_CA_CERTS = $caminhoDaCA
npm.cmd run dev -- --hostname 127.0.0.1
```

Abra `http://127.0.0.1:3000/portfolio-knowledge-service` e selecione **Projetos**. Os quatro primeiros parâmetros podem ser configurados no `.env.local` ignorado pelo Git. Use `NODE_EXTRA_CA_CERTS` no ambiente do processo antes de iniciar o Node. A origem e a CA ficam no servidor. Ao terminar, encerre o Next e o Java, pare somente o container de ID `$db` e remova a rede de ID `$network`. Descarte o diretório privado do ensaio após confirmar que os serviços pararam.

## Revisar projetos reais

O [procedimento para o catálogo persistente](knowledge-studio-persistent-dev.md) trata da operação DEV autorizada. Os comandos acima pertencem somente ao catálogo sintético descartável.

1. Prepare em canal privado uma lista de revisão com o ID e o nome exatos de cada projeto candidato. Considere slugs, siglas, nomes de clientes e qualquer contexto contratual que um identificador possa revelar.
2. Registre a autorização explícita de cada par de valores e dos responsáveis pela revisão e retirada. A visibilidade do código-fonte é tratada separadamente. Homologue o mesmo recorte inicialmente em catálogo descartável.
3. Com a lista aprovada, solicite autorização específica para controlar a publicação no catálogo DEV. A operação de publicação de registros reais e o mecanismo de retirada e auditoria dependem dessa autorização. Verifique a leitura BFF, o total e a retirada em DEV antes de considerar outro ambiente.

## Documentos e snapshots

A aba consulta a projeção V12 do Knowledge consolidado. Inicie as três aplicações pela tarefa **Portfolio: Iniciar Backends**, execute `yarn dev` e selecione **Documentos e snapshots** no Studio. O resultado esperado em DEV é HTTP 200 e a mensagem **Nenhum documento foi publicado.** do catálogo pt-BR. O catálogo público está vazio por decisão de privacidade. [Evidência de DEV](evidence/i07-public-documents-dev.md).

Os opt-ins locais são `%consolidated.knowledge.public-documents.enabled=true` em `config/application.properties` do Knowledge e `BFF_KNOWLEDGE_PUBLIC_DOCUMENTS_DEV_ENABLED=true` no `.env.local` do Next. Os valores versionados partem de `false`. O papel público lê a view `public_studio_document_projection` por JDBC com TLS verificado. O snapshot de ingestão mantém acesso mTLS interno. [Contrato público de documentos](contracts/knowledge-service.md#metadados-públicos-de-documentos-i-07) · [Operação e retorno](knowledge-studio-persistent-dev.md#documentos-e-snapshots).

## Dashboard visitante

Para homologar em DEV após aprovação, confirme V1–V12 no Knowledge e a leitura das sete views públicas pelo papel existente. Habilite `%consolidated.knowledge.public-summary.enabled=true` na configuração local do Java, valide HTTP 200 da nova rota por HTTPS com a CA de DEV e então habilite `BFF_KNOWLEDGE_PUBLIC_DASHBOARD_DEV_ENABLED=true` no `.env.local`. Preserve `BFF_INTEGRATION_ENABLED=false`.

Use **Portfolio: Iniciar Backends**, seguido de `yarn dev`, e abra o Dashboard do Knowledge Studio. Compare o resumo com as listagens públicas e acione os atalhos, incluindo Cursos concluídos. Fontes e Documentos devem mostrar zero enquanto seus catálogos públicos estiverem vazios. Para retornar, desligue primeiro o opt-in BFF e depois o Java. [Contrato do resumo](contracts/knowledge-service.md#resumo-do-dashboard-visitante-i-07).
