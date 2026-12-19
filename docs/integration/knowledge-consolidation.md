# Consolidação do Knowledge Service em uma instância

O perfil `consolidated` reúne as três superfícies no listener HTTPS do Knowledge Service. O DEV usa `127.0.0.1:8084`, a porta da aplicação original. A validação anterior usou uma porta efêmera com PostgreSQL descartável. [Resultados da troca em DEV](evidence/i07-knowledge-consolidated-dev.md).

| Superfície | Acesso |
|---|---|
| `GET /api/v1/public/projects` | Leitura anônima com TLS. Retorna `id`, `name` e paginação sem cache. |
| GET de Projetos v2, Experiências, Formação, Cursos e Competências | Leituras públicas com TLS, por caminhos habilitados e com projeção aprovada. O Next disponibiliza lista e detalhe ao visitante. [Contratos públicos](contracts/knowledge-service.md#adapter-bff-público) |
| `GET /api/v1/catalog/*` | Certificado cliente mapeado ao papel `knowledge-catalog` do MCP Portfolio Server. |
| `GET /api/v1/knowledge/documents/snapshot` | Certificado cliente mapeado ao papel `knowledge-snapshot` do Portfolio AI. |
| `/api/v1/admin/*` | Basic do DEV com papel `admin`, restrito a GET, POST, PUT e DELETE. O BFF do visitante não oferece rota administrativa. |
| Demais rotas | Negação por padrão. |

A negociação TLS permite um cliente sem certificado para atender a lista pública. Nas rotas de serviço o Quarkus exige simultaneamente o mecanismo X.509, o papel correspondente, o caminho e o método autorizados. Cada consumidor recebe uma chave própria. Para DEV, usar uma CA de clientes exclusiva para o MCP e o Portfolio AI, com emissão controlada dos nomes `portfolio-mcp` e `portfolio-ai`. A CA de servidor pode continuar a atual, com um certificado próprio para o listener consolidado. A chave privada de cada CA fica fora dos processos e do Git. [mTLS no Quarkus](https://quarkus.io/guides/security-authentication-mechanisms/#mutual-tls) · [Autorização por caminho e método](https://quarkus.io/guides/security-authorize-web-endpoints-reference/#path-matching-rules).

O datasource `public-projects` usa o papel `knowledge_studio_reader`, JDBC `verify-full` e transações Agroal desativadas. A consulta exige apenas `id`, `name` e `portfolio_published`. Um único comando SQL filtra antes de paginar e calcula o total no mesmo snapshot. O datasource padrão continua atendendo ORM e operações internas. O datasource público não executa Flyway. [Datasources do Quarkus](https://quarkus.io/guides/datasource/) · [Verificação TLS no pgJDBC](https://jdbc.postgresql.org/documentation/ssl/).

## Repetição em TEST

1. Use um checkout isolado do Knowledge, um PostgreSQL descartável com V1 e V3–V7, e a [fixture sintética do Studio](../../tests/integration/knowledge-studio-dev-fixture.sql). Use `generate_series(1, 30)` na fixture e atribua os privilégios ao papel `knowledge_studio_reader`. Configure TLS/SCRAM e gere certificados descartáveis para o servidor, MCP, AI e um cliente confiável sem papel. O certificado de servidor deve ter SAN de IP `127.0.0.1`.
2. Monte o pacote Java com `quarkus.profile=test,consolidated` e inicie-o com os mesmos perfis e com `quarkus.http.ssl-port=0`. Defina `KNOWLEDGE_TLS_CERT`, `KNOWLEDGE_TLS_KEY`, `KNOWLEDGE_CLIENT_CA`, `KNOWLEDGE_PUBLIC_JDBC_URL` e `KNOWLEDGE_PUBLIC_DB_PASSWORD` apenas no ambiente do JVM. O JDBC público deve apontar ao banco descartável e usar `sslmode=verify-full` e `sslrootcert`.
3. Defina `STUDIO_TEST_ADMIN_PASSWORD` conforme a credencial do perfil de teste. Execute `node tests/integration/knowledge-consolidated.mjs <origem-https-efêmera> <diretório-privado-dos-certificados>`. O script espera `ca.crt` e os pares `mcp.crt/.key`, `ai.crt/.key` e `unmapped.crt/.key`.
4. Verifique `pg_stat_activity`, `pg_stat_ssl` e as permissões do papel. Use outro banco descartável para a suíte Java preexistente com o perfil `test` habitual e Flyway V1–V7. Teste os clientes MCP e AI com os respectivos certificados. Para o AI, exercite apenas o cliente do snapshot e a validação dos hashes. Para o BFF, use outro Next em modo DEV numa porta efêmera e configure o upstream para o Knowledge de TEST.

## Evidências em TEST

| Verificação | Resultado |
|---|---|
| Lista pública e BFF | O Java e o Next retornaram 28 dos 30 projetos sintéticos e somente `id` e `name` por item. A matriz verificou publicação independente da visibilidade do código, páginas com 5 e 3 itens, página vazia e `no-store`. O Next carregou a CA automaticamente com Yarn 4.19.0. |
| Conexão JDBC | Uma sessão do pool público apareceu em `pg_stat_ssl` com `knowledge_studio_reader`. PostgreSQL confirmou os privilégios de leitura e a ausência de permissão de escrita e leitura de `repository_url`. Uma sonda pgJDBC com `verify-full` aceitou a conexão válida e rejeitou CA e hostname incorretos. |
| Autorização | MCP leu o catálogo, AI leu o snapshot e Basic com papel `admin` leu a API administrativa. A matriz bloqueou 16 combinações de caminhos, métodos e identidades, incluindo certificado válido sem papel, troca de identidades, acesso anônimo às rotas protegidas e certificados de serviço tentando acessar a administração. |
| TLS no HTTP | O cliente Node rejeitou CA desconhecida e hostname divergente. Os clientes Java usaram CA explícita e `hostname-verification-algorithm=HTTPS`. |
| MCP Portfolio Server | O processo do commit `3ded6b0` respondeu a discovery, anunciou 17 Tools e devolveu os 30 projetos sintéticos em `listProjects`. `resources/list` respondeu normalmente com uma lista vazia, conforme os registros dessa revisão. |
| Portfolio AI | O cliente REST, o gateway e o validador do commit `b2bb933` verificaram os 31 documentos e seus hashes por mTLS. O ensaio executou esses componentes em um JVM dedicado sem inicializar ingestão, modelo ou PGVector. A inicialização do Portfolio AI completo fica para a janela DEV. |
| Regressão e build | Os 52 testes Java no perfil legado e os 89 testes offline do BFF passaram. O pacote consolidado e o build Next em cópia isolada passaram. TypeScript passou. O ESLint registrou quatro avisos preexistentes no hook local de modernização e nenhum erro. |
| Avisos de inicialização | Os avisos de divergência entre build e runtime de Basic e usuários embutidos não reapareceram. O aviso informativo do Netty continua indicando o algoritmo padrão da biblioteca. A seleção explícita do verificador nos clientes Java e as verificações Node e pgJDBC cobrem os transportes usados. [Origem do aviso e revisão anterior](evidence/i07-public-reader-startup.md). |

O TEST usou uma CA descartável para emitir certificados de servidor e cliente, com chaves individuais. O DEV usa uma CA exclusiva para as identidades cliente, separada da CA já usada pelo servidor HTTPS e pelo PostgreSQL.

## Inicialização diária em DEV

1. No VS Code, execute **Portfolio: Iniciar Backends**. A tarefa chama o lançador local existente `Start-Portfolio.ps1`, que inicia Knowledge, MCP e Portfolio AI na ordem habitual e reaproveita os dois PostgreSQL. O lançador delega os parâmetros TLS ao [script de inicialização](../../infra/dev/start-consolidated-knowledge-dev.ps1).
2. Na raiz do Portfolio Platform, execute `yarn dev`. Abra `http://127.0.0.1:3000/portfolio-knowledge-service` e selecione **Projetos**. Os parâmetros indispensáveis ficam no `.env.local`, com `KNOWLEDGE_SERVICE_BASE_URL=https://127.0.0.1:8084` e `BFF_INTEGRATION_ENABLED=false`. A CA do Node continua restrita ao processo.

## Procedimento da troca em DEV

1. Preserve em local privado os parâmetros atuais das aplicações, tarefas do VS Code e a origem anterior do BFF. Confira V7 aplicada, os privilégios efetivos do leitor e a validade dos 28 registros aprovados. Guarde a contagem e o hash do snapshot interno de referência. Mantenha a 8444 disponível para retorno.
2. Prepare antes da janela o build e a inicialização do Knowledge com `dev,consolidated`, nessa ordem. Configure as cinco entradas locais do perfil e a credencial Basic administrativa DEV já existente. Reutilize a credencial do leitor existente e a CA do PostgreSQL, mantendo JDBC `verify-full`. Na troca, inicie o Knowledge consolidado com Flyway automático desligado, pois o esquema já está na V7. A tarefa Java deve receber o perfil no build e na inicialização.
3. Configure privadamente os dois clientes Quarkus. Para MCP, use `quarkus.rest-client.knowledge-api`. Para AI, use `quarkus.rest-client.knowledge-document-api`. Em cada processo, defina a propriedade `url` para `https://127.0.0.1:8084` e `tls-configuration-name=knowledge`. No registro `quarkus.tls.knowledge`, configure `trust-store.pem.certs` com a CA do servidor, `key-store.pem.0.cert` e `key-store.pem.0.key` com o par daquele consumidor e `hostname-verification-algorithm=HTTPS`. Reutilize o destino atual do MCP usado pelo Portfolio AI. [Registro TLS do Quarkus](https://quarkus.io/guides/tls-registry-reference/).
4. Na janela aprovada, reinicie primeiro o Knowledge e valide o certificado, a lista pública, o datasource restrito e a matriz de autorização. Reinicie o MCP e valide discovery, Tools e a consulta. Antes de reiniciar o Portfolio AI, confirme que o snapshot e seu hash correspondem à referência. Se divergirem, pause a troca para revisar a ingestão. Após iniciar o AI, verifique a saúde e os logs da integração com Knowledge e MCP.
5. Atualize somente a origem do Knowledge no `.env.local` para `https://127.0.0.1:8084`. Mantenha `BFF_INTEGRATION_ENABLED=false` e a ativação DEV exclusiva de projetos. Rode `yarn dev` e confira paginação, total e rotas bloqueadas pelo BFF. O lançador passa a CA em `infra/dev/.local/studio-public/ca.crt` ao novo processo Node antes que o Next inicie. `NODE_EXTRA_CA_CERTS` permite apontar outra CA local explicitamente. A rotina após o aceite é iniciar os backends pelas tarefas habituais e executar `yarn dev`. [Inicialização do Node com CA adicional](https://nodejs.org/docs/latest-v24.x/api/cli.html#node_extra_ca_certsfile).

## Retorno em DEV

Se for necessário retornar, encerre graciosamente Next, Portfolio AI, MCP e Knowledge. Restaure o `Start-Portfolio.ps1` preservado como `Start-Portfolio.before.ps1` em `infra/dev/.local/studio-public/consolidated`. Inicie os backends pela tarefa habitual e confira o catálogo e o hash do snapshot antes de aceitar o retorno. Inicie **Portfolio: Leitor público Knowledge DEV** e confirme os 28 projetos na 8444. Volte somente a origem do BFF para `https://127.0.0.1:8444` em `.env.local` e execute `yarn dev`. A cópia privada anterior do `.env.local` fica como referência. O retorno é de perfil, certificados e destinos, com V7 e publicação preservadas.
