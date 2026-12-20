# G-01 · Sessões e delegação em TEST

**19/12/2026 · Gate aberto.** Platform `dev@9c906cc`, MCP `pos-ia@3ded6b0`, AI `pos-ia@b2bb933` e Knowledge `pos-ia@101ade3`. As extensões ficaram nas [cópias de TEST](../../../infra/identity/session-test/README.md). A [prova de descoberta](i03-i09-discovery-test.md) continua válida para Login OIDC com PKCE, cookies, comparação de 17 schemas e erros de protocolo. A rota do produto segue desabilitada.

## Política recomendada

Permitir vários logins da mesma conta. A sessão da aplicação é identificada por cookie opaco e revogável no PostgreSQL. Cada Login independente vincula o sujeito verificado e o contexto SSO a uma concessão OAuth própria. Abas que compartilham o cookie pertencem à mesma sessão. O Keycloak mantém o SSO. O BFF pede nova delegação de curta duração para o MCP a cada operação autorizada. A revogação local, o encerramento de SSO, a revogação da concessão e a rejeição no recurso têm efeitos e tempos diferentes.

O modelo usa 8 h absolutas e 15 min de inatividade. Somente atividade explícita autenticada renova o relógio de inatividade. Em TEST o token inicial teve 35 s e a renovação ocorreu sob demanda nos 10 s finais. Esses valores acelerados não fixam a política de DEV.

## Matriz comprovada

| Cenário | Resultado e limite da prova |
|---|---|
| Login e reinício | Dois perfis Firefox independentes da mesma conta receberam 200 e 17 Tools. O observador recebeu 403. O reinício do BFF preservou os três resultados e os dois leitores tiveram valores distintos de sessão SSO, access e refresh. |
| Expiração | O ajuste das datas somente no banco descartável simulou inatividade além de 900 s e teto absoluto vencido. Ambos deram 401. Um GET não renovou a atividade e o POST protegido deu 204 e a atualizou. Não se aguardaram oito horas reais. |
| Revogação individual | Logout de A deu 200, replay 401. B permaneceu com 200 e o observador continuou autenticado com 403. |
| Revogação de conta | O POST de TEST chamou `revokeSessions` e retornou 204. A e B deram 401 e o observador 403. Não foi implementado um botão de Logout global no produto. |
| Encerramento do SSO | Após Logout local, reentrada sem senha via SSO. Após confirmação no Keycloak, novo Login exigiu interação. A renovação falhou e o cookie antigo passou a 401. |
| Administração do provedor | O controlador isolado inicialmente recebeu 401. A configuração final usou [audiência da API administrativa](https://github.com/keycloak/keycloak/blob/26.8.3/services/src/main/java/org/keycloak/protocol/oidc/mappers/AdminApiAudienceMapper.java) e escopo `kc-admin-api` restrito. Logout administrativo levou duas sessões SSO a zero. As duas sessões BFF foram negadas na renovação. A conta observadora não foi afetada. |
| Remoção e reposição da role | 200 → 403 → 200 após renovações provocadas no laboratório. Não significa invalidar permissões instantaneamente. |
| Autorização independente | O observador obteve JWT vigente, assinado pelo IdP, emissor e sujeito verificados, audiência única `mcp-api`, `azp=portfolio-bff` e escopo `mcp-console`, sem `tool-discoverer`. A chamada direta `tools/list` deu 403 no Java. O leitor obteve 200 na listagem e 403 em `tools/call`. |
| Cliente interno | A biblioteca LangChain4j MCP 1.19.3-beta29 do AI inicializou o transporte Streamable HTTP com TLS e credencial de serviço, listou 17 Tools e recebeu 403 em `server/discover` do Console. Não houve execução de Tool, inicialização do AI completo, RAG ou inferência. |

## Concessões e concorrência

A [implementação de contas da Better Auth 1.7.30](https://github.com/better-auth/better-auth/blob/v1.7.30/packages/better-auth/src/api/routes/account.ts) atualiza o token na conta vinculada. A [saída local](https://github.com/better-auth/better-auth/blob/v1.7.30/packages/better-auth/src/api/routes/sign-out.ts) remove a sessão. A retenção observada no ensaio anterior é compatível com essas responsabilidades. A biblioteca não oferece por essa configuração a separação exigida entre concessões.

No segundo ensaio, os [hooks de banco](https://better-auth.com/docs/concepts/database) impediram a persistência dos três tokens na conta. Um contexto exclusivo do callback associou a concessão cifrada à sessão, em tabela com remoção em cascata. O cookie permaneceu opaco. A delegação ficou em memória no servidor. A conexão pg usou TLS e o papel de execução não tinha CREATE no schema. Não houve migração dos bancos de DEV.

- Oito usos simultâneos no servidor produziram um único token renovado. Oito GET concorrentes pelo Firefox retornaram 200 com 17 Tools cada e uma rotação em uma sessão nova. O PostgreSQL serializou a decisão com bloqueio de linha e releitura dentro da transação.
- A tentativa controlada de reapresentar o refresh anterior foi recusada com `invalid_grant`. A próxima renovação da concessão afetada também falhou e a sessão foi excluída. Não houve tentativa automática com o token antigo.
- A prova usou **um** BFF. Falta exercitar múltiplas instâncias, Logout durante a rotação, falha entre resposta do provedor e commit, perda de banco e limites de espera. A transação mantém bloqueio durante a chamada remota. O protótipo também usa o segredo da biblioteca para cifragem e depende de contas pré-vinculadas. Revisar separação e rotação das chaves, atomicidade do vínculo e retenção das sessões expiradas antes de adoção.

## Validade residual

Em três logins separados, a introspecção pelo cliente de TEST informou `active=false` para os três tipos de token após a ação e a renovação seguinte falhou. Cada JWT delegado ainda foi aceito numa leitura direta no Quarkus após a revogação e rejeitado com 401 após a expiração.

| Token apresentado ao endpoint de revogação | Tempo restante até expirar o delegado no início da sonda |
|---|---:|
| Access inicial | 30,474 s |
| Refresh | 16,243 s |
| Delegado | 29,834 s |

Na terceira rodada houve nova leitura aceita **26,679 s** depois do início da revogação. É um limite inferior observado para essa rodada. Não é um teto universal nem o instante exato da invalidação. A introspecção depende do cliente que a executou. Não inferir revogação em cascata a partir dela. O [Keycloak documenta as limitações do Token Exchange](https://www.keycloak.org/securing-apps/token-exchange). A validação local de JWT confere assinatura e validade sem consultar a sessão remota a cada requisição.

**Proposta para revisão.** Restringir a descoberta a tokens de até 35 s, nunca além do tempo restante da sessão, impedir novos envios após revogação local e revalidar antes da entrega. Medir e aprovar explicitamente a tolerância de relógio. Se o risco exigir bloqueio imediato, condicionar a autorização no recurso a um estado de revogação verificável, com negativa em falhas. Não estender essa janela a operações de escrita ou execução. O ensaio não comprova Back-Channel Logout nem uma única ação combinando Logout local e remoto.

## Adequação das dependências

**Manter a Better Auth como candidata principal, sem adoção definitiva.** Login, callback, cookies e revogação local funcionaram. A política de concessões individuais exigiu uma extensão com APIs da biblioteca. O problema da abordagem nativa por conta não justifica trocar a biblioteca enquanto essa extensão for tecnicamente viável. Reavaliar se a extensão precisar substituir validações da biblioteca ou não conseguir resolver a atomicidade e a recuperação.

| Componente avaliado | Responsabilidade no ensaio |
|---|---|
| Better Auth 1.7.30 | Login, verificação OIDC, cookies, sessões e revogação local. A extensão usa os hooks e utilitários de cifragem da versão avaliada. |
| pg 8.23.0 e PostgreSQL 18.7 | Persistência, vínculo e bloqueio de linha por sessão. |
| openid-client 6.9.1 | Operações de protocolo no servidor, incluindo [refresh](https://github.com/panva/openid-client/blob/v6.9.1/docs/functions/refreshTokenGrant.md), troca, revogação e introspecção nas sondas. Nenhum segundo fluxo de Login. |
| jose 6.3.1 | Verificação dos JWTs de acesso e delegação no BFF, incluindo sujeito, emissor e audiência. |
| Quarkus OIDC 3.40.1.1 | Autenticação independente no recurso, seguida da autorização por consumidor e método na cópia do MCP. |
| Keycloak 26.8.3 | SSO, emissão, rotação, delegação e revogação no provedor. A imagem avaliada permanece bloqueada para adoção. |

## SCA e manutenção

O [inventário](g01-components.csv) registra observações por origem, com sobreposição entre grupos. `none` significa que a consulta não encontrou alerta. A coluna de alertas preserva os retornos brutos mesmo quando o intervalo publicado exclui a versão instalada.

- O npm audit consultou 485 entradas de dependências do lock descartável e não informou vulnerabilidades. Foram encontrados 400 pacotes instalados na cópia Linux, sendo 338 marcados para desenvolvimento e 62 sem essa marca. Better Auth, pg, openid-client e jose declararam MIT. Playwright declarou Apache-2.0. O npm marcou ESLint 9.39.5 como obsoleto. Rever a [manutenção do ESLint](https://eslint.org/version-support/) na trilha de ferramentas. Essa ocorrência não pertence ao runtime de autenticação.
- A primeira consulta OSV incluiu 153 coordenadas do pacote MCP e a biblioteca MCP do cliente AI. Nenhum alerta. Quarkus OIDC declarou Apache-2.0. A segunda consulta partiu de 351 nomes de JARs do IdP e 14 do conjunto cliente. Foram consultadas 361 coordenadas distintas. O inventário é uma triagem de dependências, sem varredura das camadas de sistema operacional ou certificação jurídica de redistribuição.
- As licenças incluem alternativas EPL/GPL com exceção de classpath, MIT e Apache. No aplicativo preexistente também há termos próprios do GSAP, licença de libvips e obrigações de atribuição. Verificar avisos e redistribuição por artefato antes de adotar. Os resultados não constituem uma atualização de versão.

| Alerta moderado | Triagem |
|---|---|
| [CVE-2026-118259](https://github.com/advisories/GHSA-ccrj-gw8r-854m) | `opentelemetry-api` 1.62.0 está no intervalo afetado. O risco é consumo de CPU ao processar contexto de rastreamento. A presença foi confirmada na imagem do IdP, a alcançabilidade do caminho vulnerável não foi demonstrada. Exigir distribuição mantida com 1.67.0 ou correção equivalente comprovada e nova SCA. Não substituir JARs avulsos na distribuição. |
| [CVE-2025-9162](https://github.com/advisories/GHSA-8hxp-qmph-w5gq) | OSV sinalizou o módulo de armazenamento do Keycloak. 26.8.3 está fora das faixas publicadas, que terminam antes de 26.2.9 e 26.3.4. O ensaio não usou o recurso de importação do operador Kubernetes. |
| [CVE-2024-9666](https://github.com/advisories/GHSA-jgwc-jh89-rpgq) | OSV sinalizou o servidor Quarkus do Keycloak. 26.8.3 está fora das faixas publicadas, que terminam antes de 24.0.9 e 26.0.6. Não se habilitou proxy com encaminhamento de headers. |

A conferência do lock, dos POMs e da herança de licenças completou as 915 linhas do inventário. As 24 coordenadas corrigidas por versão, classificador ou nome de artefato receberam a marca `idp-and-client-normalized` e foram consultadas novamente sem alertas adicionais. A licença de istack foi confirmada no [POM pai 3.0.10](https://repo.maven.apache.org/maven2/com/sun/istack/istack-commons/3.0.10/istack-commons-3.0.10.pom). As entradas baseadas em nomes de JARs não equivalem a um SBOM assinado. O alerta de OpenTelemetry continua aberto.

## Critérios para a próxima revisão

1. Selecionar uma distribuição corrigida do IdP e confirmar SCA, licenças e manutenção da versão efetivamente proposta.
2. Aprovar o limite residual para descoberta ou exigir revogação verificável no recurso. Verificar teto da sessão, relógios, encerramento remoto, mesma sessão SSO em diferentes logins e invalidação entre abas.
3. Validar em TEST dois BFFs, falha de banco, rotação concorrente com Logout e recuperação de concessões em estado incerto. Revisar auditoria por ator, separação de chaves e controles de custo e espera.
4. Revisar a [topologia proposta](../identity-i03.md) e obter aprovação de dependências e ativação separadamente. O ensaio não autorizou ambientes administrativos.

## Isolamento e preservação

Dois controles positivos e dois negativos de rede antes do ensaio. Oito participantes em dez redes internas isoladas sem rota padrão, portas publicadas, socket ou volumes persistentes. Dois bancos em tmpfs. Controle administrativo e cliente AI separados de BFF e browser. Nenhuma correspondência dos marcadores pesquisados nos logs inspecionados e nos 61 arquivos estáticos do Next. A leitura do catálogo pelo navegador também recusava marcadores de tokens. A busca por padrões não prova ausência absoluta de vazamentos.

O pacote MCP foi compilado offline. Não se repetiram os 133 testes BFF, o build principal, os testes de fronteira ou a homologação do Studio da revisão anterior. A aplicação principal e os checkouts Java ficaram intactos. As oito áreas do Studio, V1–V12 e a referência de 392 documentos e 545 chunks permanecem como evidências anteriores. Não houve consulta nem alteração do índice.

Os oito containers, dez redes, três imagens exclusivas e a pasta privada foram removidos. Inventário de volumes original preservado. Os dois PostgreSQL de DEV permaneceram saudáveis e os listeners de 3000, 8081, 8083 e 8084 estavam presentes. O bloqueio `ISOLATION_REVIEW_REQUIRED` permanece vigente.
