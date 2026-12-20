# G-01 · Endurecimento de sessões em TEST

**19/12/2026 · Gate aberto.** Base Platform `dev@1e4658b`. Referências preservadas em `pos-ia` para MCP `3ded6b0`, Knowledge `101ade3` e AI `b2bb933`. A [prova OIDC anterior](g01-session-test.md) e a [descoberta](i03-i09-discovery-test.md) continuam identificadas por revisão. A nova [aplicação descartável](../../../infra/identity/hardening-test/README.md) usa dois processos Next e um emissor simulado. Não houve nova emissão OAuth, execução do Keycloak ou chamada Java.

## Distribuição e SCA

**Nenhuma imagem aprovada.** Na [distribuição estável](https://www.keycloak.org/downloads) 26.8.3 e na [prévia](https://www.keycloak.org/nightly/), o conteúdo verificado inclui `io.opentelemetry.opentelemetry-api-1.62.0.jar`. O [aviso do OpenTelemetry](https://github.com/advisories/GHSA-ccrj-gw8r-854m) identifica consumo quadrático de CPU ao interpretar tracestate e correção em 1.67.0. A presença foi comprovada. A alcançabilidade na configuração do produto permanece indeterminada.

| Referência no Quay | Verificação estática Linux amd64 |
|---|---|
| [26.8.3](https://www.keycloak.org/2026/12/keycloak-2683-released) | Índice `sha256:d4b6ba7b426d96b94d4b47d631d6eaa435c86a4857785491522aec92c51bc222`. Conferência das quatro camadas da imagem exportada e inventário por scanner |
| 999.0.0-SNAPSHOT | Índice `sha256:c8093c1ed4661f3438b96880aade03fca5686b772a2adcfdb537fe6083d2e61d`, manifesto `sha256:baacf415569e55db2af948c243b6fea67fa118355153bd926b2b552971ef7571`. Somente inspeção da camada de aplicação `sha256:7ec567747351bf185c425b2f053540836196bf7d219588b4de0e2d3568ba821d`. Sem promoção da prévia ou SCA completa dela |

[Resultado sanitizado do Trivy](g01-keycloak-sca.json) para a **estável**. Versão 0.77.0, SHA-256 do ZIP `a9edb7f1fa8cc1617368dc9012a949448f37e0649f3995028bf15d0915115ceb`. Inspeção da exportação com `image --scanners vuln --list-all-pkgs --input keycloak.tar --format json`. Datas das bases no JSON. Contagem por pacote e vulnerabilidade, com 38 identificadores distintos.

| Origem | Entradas | Críticas | Altas | Médias | Baixas |
|---|---:|---:|---:|---:|---:|
| Red Hat 9.9 | 44 | 0 | 3 | 31 | 32 |
| JAR | 515 | 0 | 0 | 1 | 0 |
| Total | 559 | 0 | 3 | 32 | 32 |

As altas são CVE-2026-91403 em java-21-openjdk-headless (`will_not_fix`) e CVE-2026-154739 e CVE-2026-154740 em sqlite-libs (`affected`). O estado `fixed` de CVE-2026-118259 no JSON indica disponibilidade de versão corrigida. A instalada ainda é 1.62.0. Aguardar nova estável ou avaliar distribuição mantida com backport atestado pelo fornecedor, confirmar pacote e boletim, tratar as altas, repetir SCA e revisar licenças antes do ensaio com IdP. Sem trocar JARs, suprimir alertas ou promover nightly.

No [lock de TEST](../../../infra/identity/hardening-test/app/package-lock.json.in) com SHA-256 `61a31ff04d388751a3f37f0f1a8fb688e9ea078b88956bf92ca8de35a07b8d69`, npm audit informou zero alertas em 106 dependências. Todos os 106 registros possuem integridade. Next 16.5.1, React e React DOM 19.3.1, Better Auth 1.7.30, pg 8.23.0, Playwright 1.58.2. PostgreSQL 18.7 via TLS. O lock também inclui openid-client 6.9.1 e jose 6.3.1 para avaliação anterior de protocolo. Quarkus OIDC 3.40.1.1 permanece na prova Java anterior. [Inventário e licenças anteriores](g01-components.csv) preservados. O escopo desta nova SCA cobre o lock de TEST e o IdP estável. Não certifica outras imagens, os checkouts principais ou uma futura versão do provedor.

## Sessões e falhas

Política aprovada para homologação. Um contexto por Login, várias sessões por conta, concessões separadas, 15 minutos de inatividade explícita, 8 horas absolutas, rotação obrigatória sob demanda e revogação individual ou global. O ensaio usa Better Auth com contas locais sintéticas, cookie `__Host-hardening` Secure, HttpOnly e SameSite=Lax. O navegador nunca recebe o material da concessão. Os dois processos em um container usam portas privadas distintas e o mesmo PostgreSQL em tmpfs. A falha de um host inteiro ou de réplicas geográficas permanece fora da prova.

| Cenário | Evidência nova |
|---|---|
| Login e perfis | Firefox com três perfis persistentes. Sem sessão 401, dois leitores da mesma conta com concessões distintas e observador autenticado 403. Respostas sem cache e correlação por UUID |
| Duas instâncias | Duas rodadas de 12 POSTs simultâneos com 200 nas duas portas. Uma reserva, emissão simulada e gravação por rodada. Os vencedores foram processos diferentes. Uma rodada após recuperação e redução das ACLs |
| Prazos | Teto de 8 h conferido no banco. Atividade com idade de 14 min voltou a menos de 1 min após leitura. Status não atualiza atividade. Inatividade de 16 min e teto vencido geraram 401 por alteração de relógio lógico nas linhas de TEST |
| Reinício e saída | Reinício preservou acesso. Três abas perderam o painel sintético após Logout por botão. Cookie reapresentado em ambas as portas recebeu 401. O outro perfil leitor permaneceu válido até Logout global. O observador manteve 403. Consulta periódica em primeiro plano e sinal entre abas da mesma origem. Sem garantia de tempo de tela em abas suspensas |
| Logout durante renovação | Emissão simulada em 3100, Logout em 3101. A gravação condicional não encontrou a concessão, descartou o retorno e finalizou com 401 |
| Processo encerrado | Interrompido após reserva e, separadamente, após emissão antes da persistência. A outra instância recusou a sessão vencida em ambos os casos. Reinício não a recuperou |
| Erro de persistência | Exceção simulada e, separadamente, retirada efetiva de UPDATE em lease após emissão. Dois eventos de incerteza, 401 e remoção da sessão. Privilégio restaurado e nova autenticação necessária |
| Perda de leitura | SELECT negado em lease deu 503 e painel ausente. Acesso recuperado ao repor a permissão. Sem teste de queda física do banco ou perda da resposta de COMMIT |

A decisão usa bloqueios de linha e uma reserva persistida **antes** de sair da transação. Quem aguarda relê o estado. A gravação exige o mesmo dono, sessão e reserva ainda válidos. Prazo de 5 s exclusivo da fixture. Uma reserva abandonada invalida o acesso e é eliminada na próxima leitura protegida. Não há retry com o valor anterior. As sete correlações de rotação tiveram dois sucessos, um descarte por saída, uma parada antes da emissão, uma após emissão e duas falhas de persistência. A fixture prova a coordenação do banco. A detecção de reuso de refresh pelo provedor foi observada apenas no ensaio anterior de um BFF.

## Chaves, privilégios e auditoria

- Anel de duas chaves aleatórias de TEST separado do segredo de sessão. Cifragem e decifragem pelas APIs mantidas de Better Auth. Com as duas versões legíveis, 3101 recifrou A na leitura e manteve B em v1. Com mínimo v2, 3100 aceitou A e negou status e leitura de B com 401. Retirada lógica em um processo. Ambas as chaves continuaram montadas até o descarte. Ainda é preciso provar retirada em toda a frota, rotação do segredo de sessão, restauração segura e resposta à perda de chaves.
- PostgreSQL com TLS, migrador separado, runtime sem CREATE no schema, somente SELECT em contas e usuários após a carga, somente INSERT em eventos. No teste final retirados privilégios sobre verification e DELETE direto em lease. A ausência de UPDATE em toda a tabela de sessão impediu SELECT FOR UPDATE com 503 antes da reserva. UPDATE restrito a updatedAt foi suficiente. A remoção da concessão ocorre por cascata.
- Correlação por UUID, instante, tipo e processo. Foram observados 15 logins, nove negativas de autorização, duas saídas locais e duas globais. Sem correspondências dos marcadores verificados nos dez arquivos estáticos, dois logs Next e logs Compose. Inspeção por padrões e amostras não garante ausência universal. Faltam ator pseudonimizado, vínculo entre BFF, IdP e Java, política de retenção, proteção contra adulteração e recuperação de indisponibilidade da auditoria.
- A cifragem cobre o material simulado da concessão. O identificador de sessão do modelo padrão e demais dados do banco exigem controles próprios de armazenamento e backup. Segregar a chave do conteúdo protegido e usar cofre por ambiente. O ensaio descartável não comprova cifragem física, custódia externa, expurgo ou recuperação de backups.

## Janela residual de descoberta

No [ensaio anterior](g01-session-test.md) o realm configurou 35 s. O [validador do BFF](../../../infra/identity/session-test/app/oidc.mjs.in) só rejeita duração superior a **60 s**. O tempo restante na primeira sonda foi de 30,474 s, 16,243 s e 29,834 s conforme a revogação. Houve leitura aceita 26,679 s após o início de uma revogação. Após expiração houve 401. A retirada da role produziu 403 após renovar. Introspecção inativa e renovação recusada para o cliente testado não demonstram recusa imediata de toda nova troca. O [Keycloak documenta](https://www.keycloak.org/securing-apps/token-exchange) que revogar o access token original não revoga em cadeia o access token trocado.

Para a última **admissão** no recurso, orçar o atraso até cessar a emissão, mais a vida máxima do último JWT, mais a defasagem desfavorável entre relógios, a tolerância do verificador e a granularidade temporal. Para entrega, considerar respostas em voo e revalidar. Mesmo 35 s de vida consumiriam todo o orçamento antes dos demais termos. Sem limite para novas emissões com autorização antiga ou desvio de relógio não há teto comprovado desde a revogação.

No próximo TEST com IdP liberado, medir emissão, recusa de nova troca, último aceite e primeira recusa por Logout, revogação administrativa e retirada de role. Testar também requisições concorrentes em voo. Exigir `iat` e `exp`, limitar duração e idade no BFF e no Java ao orçamento restante da sessão, explicitar e medir [lifespan-grace e age](https://quarkus.io/guides/security-oidc-configuration-properties-reference/). Avaliar `quarkus.oidc.token.require-jwt-introspection-only` com [cliente confidencial do recurso](https://www.keycloak.org/securing-apps/oidc-layers), sem cache positivo, com negação em falha e verificação dos claims e da capacidade atual. O simples fallback de introspecção por falta de chave não faz essa verificação a cada acesso. Se o token continuar ativo após retirada da role, exigir estado de autorização corrente ou revogação verificável no recurso. Nenhuma aceitação de 35 s ou extensão a execução ou CRUD.

## Decisão e preservação

Better Auth permanece candidata principal para Login, cookies e sessões. O vínculo por concessão, a reserva transacional, a recuperação e a autorização exigem extensão. Antes de adotar, validar a criação atômica de sessão e concessão, falhas reais do provedor, concorrência de duas instâncias com OAuth, logins sob o mesmo SSO, saída local combinada com encerramento remoto, revogação administrativa entre abas e tratamento de falhas remotas. A prova anterior de SSO e de revogação administrativa foi separada.

Duas sondas positivas e duas negativas entre redes de TEST. Duas redes internas isoladas, sem rota padrão, acesso a DEV, portas publicadas, socket ou volumes persistentes. Três containers, duas redes e as duas imagens exclusivas removidos. Pasta privada descartada. Oito volumes preservados e ambos os PostgreSQL de DEV saudáveis. Bloqueio `ISOLATION_REVIEW_REQUIRED` preservado.

Sem mudança no produto ou nos backends. Reutilizadas as evidências das oito áreas, V1–V12, 17 Tools, negação de execução e segregação do AI. Sem reexecutar testes do produto ou consultar o manifesto de 392 documentos e 545 chunks. O próximo passo é a seleção de distribuição corrigida, seguido da repetição integrada em TEST e revisão da [topologia de DEV](../identity-i03.md).
