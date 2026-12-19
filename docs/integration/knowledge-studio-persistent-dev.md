# Catálogo persistente do Knowledge Studio em DEV

## Estado após a manutenção de DEV

A V7 está aplicada e a lista visitante está habilitada em DEV para os 28 pares de ID e nome aprovados. O PostgreSQL mantém o volume e a porta locais existentes e exige TLS/SCRAM para o papel exclusivo do Studio. A homologação registrou a retirada e a republicação controladas de um dos registros. [Evidências da manutenção](evidence/i07-knowledge-studio-persistent-dev.md).

A [consolidação na instância original](knowledge-consolidation.md) foi validada em TEST e incorporada à rotina DEV. A 8444 é a origem reservada para retorno. [Evidências da consolidação em DEV](evidence/i07-knowledge-consolidated-dev.md).

## Inspeção inicial em modo somente leitura

O PostgreSQL DEV do Knowledge foi identificado pelo container persistente e pela porta `127.0.0.1:5433`. A consulta executou por socket local, com transação `READ ONLY` e limites de espera. Antes da manutenção, encontrou PostgreSQL 18.7, **28 projetos**, histórico Flyway V1–V6 com sucesso, ausência de `projects.portfolio_published`, TLS desligado e ausência do papel `knowledge_studio_reader`. O parâmetro `ssl` tinha contexto `sighup` e os arquivos PostgreSQL e HBA já ficavam no volume atual.

A lista de revisão contém somente IDs e nomes, em um JSON privado, fora do versionamento. Cada linha é uma candidata. A revisão de uma linha autoriza seus valores exatos. Código público ou privado continua uma dimensão independente.

O perfil DEV do Java interno tem `quarkus.flyway.migrate-at-start=true` como padrão na configuração versionada. A tarefa consolidada substitui esse valor por `false` ao iniciar o Knowledge original. As migrations persistentes exigem execução autorizada, backup e prova de restauração.

## Operação diária

Execute **Portfolio: Iniciar Backends** no VS Code e `yarn dev` na raiz do Portfolio Platform. O Knowledge original atende a consulta pública em `https://127.0.0.1:8084`. Abra `http://127.0.0.1:3000/portfolio-knowledge-service` e selecione **Projetos**. [Configuração consolidada e retorno](knowledge-consolidation.md).

### Fontes e evidências

O ambiente consolidado possui Flyway V1–V11. O papel `knowledge_studio_reader` recebeu apenas `SELECT` sobre a nova view `public.public_studio_source_projection` para esta área. O perfil local do Knowledge usa `%consolidated.knowledge.public-sources.enabled=true` em `config/application.properties`, e o `.env.local` ignorado pelo Git usa `BFF_KNOWLEDGE_PUBLIC_SOURCES_DEV_ENABLED=true`. O Next conserva `BFF_INTEGRATION_ENABLED=false`. Os valores versionados partem de `false`.

Selecione **Fontes e evidências** para verificar a integração. O resultado esperado é HTTP 200 e “Nenhuma fonte foi publicada.”. A área usa o BFF de mesma origem e a conexão HTTPS do Knowledge original. Um detalhe sem aprovação fica indisponível com HTTP 404. A publicação de qualquer fonte exige autorização própria.

Para suspender a leitura pública, ajuste primeiro o opt-in local do BFF para `false` e confirme o bloqueio da rota. Depois desligue o opt-in local do Knowledge e confirme o 404 por HTTPS. Se for preciso desfazer toda a configuração desta ativação, use as cópias privadas para restaurar somente os valores alterados, preservando alterações locais posteriores. A V11 é aditiva e permanece registrada. Uma eventual restauração integral do banco exige análise das alterações posteriores ao backup. [Evidências da V11 em DEV](evidence/i07-public-sources-dev.md).

### Documentos e snapshots

O catálogo persistente está na V12. A aba visitante usa somente a view de metadados autorizados e retorna HTTP 200 com zero documentos e zero vínculos públicos. Os 47 documentos internos conservam seus conteúdos, metadados e relações. Os opt-ins locais de Documentos estão ativos no Knowledge e no BFF, com `BFF_INTEGRATION_ENABLED=false`. [Configuração da aba](knowledge-studio-dev.md#documentos-e-snapshots) · [Evidência de DEV](evidence/i07-public-documents-dev.md).

Para suspender Documentos, desligue primeiro `BFF_KNOWLEDGE_PUBLIC_DOCUMENTS_DEV_ENABLED` no `.env.local`. Depois ajuste `%consolidated.knowledge.public-documents.enabled` para `false` na configuração local do Knowledge e confirme o 404 nas duas fronteiras. As cópias privadas preservam os valores anteriores de ambos os arquivos. Se necessário, compare com as cópias e restaure somente os valores desta ativação. A V12 aditiva continua registrada no Flyway. Uma restauração integral do banco exige autorização própria e análise das alterações posteriores ao backup.

### Dashboard visitante

O Dashboard está homologado em DEV. O resumo consolidado usa as sete views públicas e o mesmo papel de leitura, com o PostgreSQL Knowledge na V12. Os opt-ins locais foram ativados sobre o perfil consolidado. As configurações anteriores ficam em cópias privadas fora do Git. [Configuração da aba](knowledge-studio-dev.md#dashboard-visitante) · [Evidência de DEV](evidence/i07-public-dashboard-dev.md).

Para suspender somente o Dashboard, desligue `BFF_KNOWLEDGE_PUBLIC_DASHBOARD_DEV_ENABLED` no `.env.local` e depois `%consolidated.knowledge.public-summary.enabled` na configuração local do Knowledge. Confirme o 404 nas duas rotas. Use as cópias privadas como referência para restaurar apenas os dois valores, preservando mudanças locais posteriores. O retorno da operação consiste nos dois opt-ins.

## Topologia anterior para retorno

O procedimento anterior usa um **processo Quarkus complementar** a partir do Knowledge fixado em `d57bec0`, na porta local `8444`. Esse processo oferece somente a lista pública, com as APIs local e administrativa desabilitadas no build e Flyway desabilitado na inicialização.

| Caminho | Configuração |
|---|---|
| Navegador → Next.js | Rota GET de mesma origem, em Next DEV |
| Next.js → Quarkus de leitura | `https://127.0.0.1:8444`, CA restrita ao processo Node, apenas `GET /api/v1/public/projects`, sem credenciais administrativas |
| Quarkus de leitura → PostgreSQL DEV | Mesmo banco na porta `5433`, JDBC `verify-full`, credencial independente `knowledge_studio_reader`, limitada à leitura de `id`, `name` e `portfolio_published` |
| MCP e Portfolio AI | A tarefa atual continua responsável pelos serviços internos e por seus destinos. O BFF continua com as demais operações bloqueadas |
| TEST | Fixtures, CAs, credenciais e instâncias descartáveis próprias |

A entrada HTTPS separada preserva o listener e as configurações do Java interno. Os dois certificados de servidor têm chaves independentes e são assinados por uma CA local exclusiva deste fluxo. A configuração do Windows e do Docker Desktop fica fora da operação. [TLS no Quarkus](https://quarkus.io/guides/http-reference#ssl) · [TLS com verificação no JDBC](https://jdbc.postgresql.org/documentation/ssl/).

## Procedimento de manutenção e recuperação

1. **Backup e V7.** Confirmar o alvo DEV pelo container, banco e histórico de V1–V6. Fazer `pg_dump` em formato custom para diretório privado e restringir seu acesso. Preservar também as configurações efetivas do servidor, o `pg_hba.conf` e as permissões necessárias para recuperação. Validar o arquivo com `pg_restore --list` e testar a recuperação em um PostgreSQL descartável. Nesse clone, homologar a V7 a partir do build fixado, com os mesmos locais Flyway de DEV (`db/migration` e `db/seed`), validação do histórico e `clean` e `repair` desabilitados. O histórico já contém a V2. A versão pendente esperada é somente a V7. Executar a mesma migração no persistente exclusivamente após autorização. As versões anteriores e seus dados devem permanecer intactos. [pg_dump](https://www.postgresql.org/docs/18/app-pgdump.html) · [pg_restore](https://www.postgresql.org/docs/18/app-pgrestore.html) · [Validação Flyway](https://documentation.red-gate.com/flyway/reference/commands/validate).
2. **TLS e papel do leitor.** Aprovar a configuração TLS no próprio PostgreSQL DEV. Instalar no volume atual somente o certificado e a chave de servidor do PostgreSQL, com leitura da chave restrita ao seu processo. Manter a chave da CA fora do container. O `pg_hba.conf` deve permitir TLS/SCRAM ao papel dedicado, para o banco e a origem efetivamente observada, e rejeitar conexões desse papel que alcancem outras regras. Preservar as entradas dos consumidores existentes. Criar o papel com segredo próprio, sem capacidade administrativa, escrita ou migração. Conceder conexão ao banco, uso do schema e leitura das três colunas após a V7. Recarregar com `pg_reload_conf()` no momento aprovado, observar `ssl=on`, validar `verify-full` e verificar as conexões existentes. Se a configuração falhar, restaurar os arquivos originais preservados e confirmar o estado efetivo. Um eventual reinício requer nova decisão se o reload não for suficiente. [SSL no PostgreSQL](https://www.postgresql.org/docs/18/ssl-tcp.html) · [Ordem de regras do pg_hba.conf](https://www.postgresql.org/docs/18/auth-pg-hba-conf.html).
3. **Publicação seletiva.** Aprovar IDs e nomes exatos em canal privado. Na janela aprovada, comparar novamente cada par ao catálogo e abortar se houver ID ausente, duplicado ou nome divergente. Em uma transação, atualizar apenas as linhas aprovadas e confirmar o conjunto afetado antes do commit. A V7 mantém todos os demais registros inicialmente com `portfolio_published=false`. A leitura por HTTPS deve mostrar apenas o conjunto autorizado e o total correspondente.
4. **Retirada e reversão.** Para retirar um ID aprovado, alterar apenas `portfolio_published` daquele registro e atualizar a lista do visitante. Verificar remoção, total menor, navegação à página válida e ausência de dados públicos em cache. Se for necessário interromper a exposição, desativar a chave do BFF, encerrar o leitor público e despublicar os IDs autorizados em transação. Uma recuperação integral do banco é uma ação separada e deve preservar as alterações legítimas feitas após o backup.

Antes de habilitar a interface com dados reais, conferir Flyway V7 registrada, permissões efetivas do papel (inclusive as herdadas de `PUBLIC`), TLS positivo com a CA e falha sem ela, HEAD e rotas fora da lista bloqueados no leitor e funcionamento da consulta interna já usada pelos consumidores. Manter evidências de dados reais em local privado.

## Comandos do leitor de retorno

O pacote, os certificados e o papel do leitor estão preparados neste DEV. Use os comandos abaixo para ativar temporariamente a origem anterior quando o procedimento de retorno for necessário.

### Preparação única

Em PowerShell, na raiz do Portfolio Platform, defina `$knowledgeRepo` com o caminho do checkout do Knowledge Service e rode:

```powershell
powershell.exe -NoProfile -File .\infra\dev\knowledge-studio.ps1 -Mode Prepare -KnowledgeRepository $knowledgeRepo
```

O comando reutiliza o pacote Java e os certificados já preparados enquanto válidos. Na primeira execução, prepara o pacote Maven offline e o par de certificados em `infra/dev/.local/studio-public`, com ACL privada. A CA dura 90 dias e os certificados, 60 dias. Material inválido ou incompleto exige revisão antes da reutilização. O comando não acessa bancos. Após a configuração de TLS, V7 e papel aprovados, armazene a credencial independente no arquivo privado `reader.pass` desse diretório, em UTF-8 sem BOM. A etapa de manutenção usa uma credencial separada do leitor.

O pacote é identificado pela revisão do Knowledge e pelos argumentos de build. Uma alteração nesses argumentos gera um pacote separado. Depois de executar `Prepare`, reinicie somente a tarefa **Portfolio: Leitor público Knowledge DEV** para usar o pacote novo. O Next.js pode continuar aberto se a origem HTTPS e a CA forem as mesmas. [Revisão da autenticação e do TLS](evidence/i07-public-reader-startup.md).

Preserve o `.env.local` existente e revise somente estas quatro entradas. Este bloco usa valores DEV e fica fora do Git.

```dotenv
BFF_ENV=dev
BFF_INTEGRATION_ENABLED=false
BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED=true
KNOWLEDGE_SERVICE_BASE_URL=https://127.0.0.1:8444
```

### Iniciar e encerrar

Com o PostgreSQL DEV saudável, continue usando **Portfolio: Iniciar Backends** para os serviços internos. Em outros dois terminais, inicie o leitor, aguarde seu listener HTTPS e inicie o Next.js. Se houver Next.js aberto neste checkout, encerre-o antes de iniciar pelo comando do Studio, para que o novo processo carregue a CA.

```powershell
powershell.exe -NoProfile -File .\infra\dev\knowledge-studio.ps1 -Mode Knowledge
```

```powershell
powershell.exe -NoProfile -File .\infra\dev\knowledge-studio.ps1 -Mode Studio
```

No VS Code, **Portfolio: Leitor público Knowledge DEV** e **Portfolio: Knowledge Studio DEV** executam os mesmos comandos. Abra `http://127.0.0.1:3000/portfolio-knowledge-service` e selecione **Projetos**. Encerre somente essas duas tarefas, ou use `Ctrl+C` nos respectivos terminais. [Tarefas do VS Code](https://code.visualstudio.com/docs/debugtest/tasks).

Na preparação, `Prepare` foi validado em diretório descartável com o build Maven offline e a verificação dos dois certificados. A segunda execução reutilizou o material. Os modos de início recusaram a configuração incompleta antes de iniciar serviços. A execução posterior com o banco persistente está registrada nas evidências da manutenção.
