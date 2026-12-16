# Operação local de identidade · I-03.2

**Bloqueado em 16/12/2026.** Manter DEV e TEST parados. O lançador recusa `up` e `verify` com `ISOLATION_REVIEW_REQUIRED` antes de criar arquivos ou processos Docker. A [janela de manutenção](../../docs/integration/evidence/i03-2-maintenance-result.md) reproduziu o acesso cruzado porque o daemon permaneceu com roteamento direto ativo. A configuração original de usuário foi restaurada. A [linha de base da sonda](../../docs/integration/evidence/i03-2-maintenance.md) registra os comandos e os pré-requisitos. A avaliação em Docker Engine Linux isolado depende de nova aprovação.

## Pré-requisitos e limites

Executar na raiz do repositório em PowerShell, com Node 24, Git para Windows com OpenSSL, Docker Desktop Linux amd64 no contexto `desktop-linux` e Compose v5.8.1 conforme ensaio. Sem instalação de dependências npm. Manter `BFF_INTEGRATION_ENABLED=false` e usar somente `dev` ou `test`. Não definir `DOCKER_HOST`, `COMPOSE_FILE` ou `COMPOSE_PROFILES`. Não há perfil PROD.

| Recurso | DEV | TEST |
|---|---|---|
| Projeto | `portfolio-id-dev` | `portfolio-id-test` |
| Realm | `portfolio-dev` | `portfolio-test` |
| IdP HTTPS reservado | `https://id.dev.portfolio.test:8443` | `https://id.test.portfolio.test:9443` |
| Origem Next reservada | `https://app.dev.portfolio.test:3000` | `https://app.test.portfolio.test:3100` |
| Banco do IdP, sem publicação | `keycloak_dev` | `keycloak_test` |
| Banco de sessões, destino previsto | `sessions_dev` em `127.0.0.1:55432` | `sessions_test` em `127.0.0.1:56432` |

O [Compose preservado](compose.yaml) define três serviços por projeto. `idp-db` e Keycloak compartilham a rede interna `idp`. Somente Keycloak está em `web` e somente `session-db` em `session`. As três redes são internas. As portas solicitadas no YAML não foram publicadas efetivamente nessa configuração. Não há HAProxy de serviço. A [sonda separada](probe.cfg) rejeita todas as conexões, sem destino configurado.

Cada servidor PostgreSQL usa volume próprio `<projeto>_idp-data` ou `<projeto>_session-data` em `/var/lib/postgresql`, conforme a [imagem 18](https://hub.docker.com/_/postgres). A inicialização restringe logins por banco e papel, exige TLS e SCRAM-SHA-256 e separa o papel de migração sem login do runtime de sessões. Nenhuma tabela do Better Auth. O Keycloak exige verificação de servidor JDBC e readiness do banco. A gestão de saúde fica no loopback do container em 9000. O acesso à console administrativa na origem HTTPS ainda requer prova de restrição. Não há administrador de bootstrap nos usuários de aplicação.

O [template](realm.mjs) cria `portfolio-bff` confidencial, S256, callback único, `knowledge-api` e `mcp-api` como recursos. Somente identidades sintéticas. O [ensaio OIDC](oidc.test.mjs) aponta a conexão para loopback, usa Host e SNI do perfil com a respectiva CA e interrompe o redirecionamento antes do Next. As [origens, issuers e callbacks](../../docs/integration/identity-lab-i03.md) continuam fixos. Não altera DNS, hosts ou confiança do Windows. A resolução no navegador e o TLS do Next continuam pendentes.

## Validação sem iniciar serviços

```powershell
node --test infra/identity/lab.test.mjs
$env:LAB_OWNER = 'validation-only'
docker compose -p portfolio-id-dev --env-file infra/identity/dev.env.example -f infra/identity/compose.yaml config --quiet
docker compose -p portfolio-id-test --env-file infra/identity/test.env.example -f infra/identity/compose.yaml config --quiet
Remove-Item Env:LAB_OWNER
```

Os exemplos contêm apenas o perfil e portas. O lançador usa valores fixos e o identificador local de propriedade. A validação de modelo não testa portas, credenciais, disponibilidade ou isolamento. Os [testes offline](lab.test.mjs) verificam o bloqueio e os templates sem ler material privado.

## Diagnóstico específico de rede

Somente para uma revisão autorizada, com os dois projetos parados e as quatro portas livres, executar `node infra/identity/lab.mjs probe`. Requer as imagens locais de HAProxy e PostgreSQL pelos digests do [relatório](../../docs/integration/evidence/i03-2.md). O diagnóstico usa `--pull never`, não inicia Keycloak ou bancos e não monta volumes persistentes. Cria duas instâncias temporárias do HAProxy com publicação restrita a loopback e três bridges exclusivas, incluindo uma rede externa ao par. As sondas de cliente usam somente o Bash da imagem PostgreSQL.

O teste compara a origem vista pelo proxy em conexões do Windows, do perfil oposto e da terceira rede, incluindo o caminho via `host.docker.internal`. `AMBIGUOUS_PROXY_SOURCE` significa que conceder acesso pelo IP do Windows incluiria uma origem proibida. Mesmo que cesse a ambiguidade, ainda será necessário demonstrar isolamento com as ACLs efetivas, destinos fixos e os serviços reais. O teste não libera as pilhas.

O encerramento das sondas usa somente os IDs gerados na execução. Em interrupção, identificar recursos pelo prefixo `portfolio-id-probe-` e label `io.portfolio.identity.probe=true`, verificar a propriedade antes de agir e limitar a recuperação aos IDs da tentativa. Não usar limpeza global.

## Parada e recuperação

- Para paradas controladas usar `node infra/identity/lab.mjs stop test` e `node infra/identity/lab.mjs stop dev`. O lançador confere projeto, nomes e label de propriedade. A parada preserva os volumes e arquivos privados. Não remover volumes nem recriar segredos sobre um banco inicializado.
- `.local/dev` e `.local/test` contêm credenciais, chave da CA, certificados, identificador e JSON de importação com segredos. O gerador usa aleatoriedade criptográfica, ACL local e arquivos exclusivos. Não exibir, enviar, versionar ou incluir esse diretório no contexto de build. A CA local dura 90 dias e os certificados 60 dias. O verificador exige validade, assinatura, nome e correspondência da chave. Se material faltar, divergir ou expirar, manter parado e restaurar o conjunto protegido correspondente ao perfil ou planejar rotação revisada. Não regenerar o proprietário para assumir recursos desconhecidos.
- Recuperar cada conjunto de volumes junto com o material privado do mesmo perfil. O SQL de inicialização roda apenas num cluster novo e a [importação inicial](https://www.keycloak.org/server/importExport) ignora realms existentes. Divergência requer revisão das configurações efetivas e migração aprovada. O TEST recuperado é persistente e fica reservado a este ensaio. Não tratar seus dados como uma nova execução limpa.
- Após correção e revisão do isolamento, reavaliar o bloqueio no código. A sequência prevista é `node infra/identity/lab.mjs up dev`, depois `node infra/identity/lab.mjs up test` e `node infra/identity/lab.mjs verify`. Confirmar o estado dos serviços, listeners e controles negativos antes de autenticar. Em falha, parar os dois perfis e guardar apenas evidências sanitizadas. Repetir após parada e reinício, comparando os identificadores dos volumes, realms, chaves de assinatura e usuários. Homologar restauração em ambiente descartável autorizado antes de depender de backups.
- O [verificador](verify.mjs) usa `docker exec` apenas para inspeção e testes locais de banco e rede. A comunicação normal não depende de exec. O resultado cobre somente os cenários programados. O [aceite](../../docs/integration/roadmap.md) exige também a matriz de isolamento do relatório.
