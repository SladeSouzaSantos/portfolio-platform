# Tarefas de integração

Este arquivo registra a execução e a retomada das tarefas ativas. O [roadmap](roadmap.md) reúne o escopo, as prioridades e os critérios de cada incremento.

Use um dos estados **Pendente**, **Em andamento**, **Implementado**, **Homologado em TEST**, **Aguardando aprovação**, **Homologado em DEV** ou **Bloqueado**. Ao retomar, confira branches, revisões, diffs e recursos em execução antes de fazer alterações. Atualize o checkpoint após cada subtarefa significativa e vincule evidências públicas sem incluir dados privados.

## I-07 · Ativação de Cursos e Competências em DEV

- **Estado** — Homologado em DEV.
- **Repositórios** — Portfolio Platform `dev@725eaab` e Knowledge Service `pos-ia@d561ac9`.
- **Dependências e aceite** — V10 homologada em TEST, aprovação privada para DEV, restauração verificável, publicação mínima, validação da interface e regressão das integrações existentes.
- **Validações** — Java e BFF conferiram 323 detalhes e 467 relações. O Playwright homologou as duas abas e confirmou os totais e detalhes das cinco áreas ativas após a republicação. Passaram 52 testes Java, 116 testes BFF, TypeScript, ESLint, build, fronteira server-side, inspeção de artefatos e integridade JSON. MCP e manifesto vetorial conferiram em leitura. [Evidências da ativação](evidence/i07-public-learning-dev.md).
- **Bloqueadores e aprovações** — Aprovação da V10, dos valores e da retirada temporária atendida. O próximo recorte aguarda revisão.
- **Último checkpoint** — 130 cursos, 6 trilhas, 106 competências, 87 tecnologias e 467 relações ativos em DEV após republicação. A auditoria confirmou V1–V10 com sucesso, leitura restrita e integridade das 39 tabelas anteriores.
- **Próxima ação** — Revisar os resultados desta homologação antes de definir outro recorte.

- [x] Reconciliar Git, evidências e escopo aprovado.
- [x] Conferir conjunto aprovado, preparar backup e validar restauração.
- [x] Aplicar somente a V10, publicar os valores aprovados e verificar privilégios.
- [x] Habilitar as duas operações em DEV.
- [x] Homologar API, Playwright, retirada e regressões.
- [x] Registrar as evidências de preparação e a próxima tarefa.
- [x] Atualizar o roadmap, os guias e as evidências após a homologação em DEV.

## I-07 · Revisão da ativação e definição do próximo recorte

- **Estado** — Implementado.
- **Repositórios** — Portfolio Platform e Knowledge Service.
- **Dependências e aceite** — Concluir a homologação em DEV e obter a revisão do usuário. Registrar o próximo recorte no roadmap com critérios verificáveis.
- **Validações** — Homologação de Cursos e Competências concluída em DEV.
- **Bloqueadores e aprovações** — O recorte seguinte foi definido pelo usuário.
- **Último checkpoint** — Fontes e evidências autorizadas para implementação e homologação sintética.
- **Próxima ação** — Executar a tarefa de Fontes e evidências.

- [x] Conferir a homologação de Cursos e Competências.
- [x] Registrar a próxima área autorizada.

## I-07 · Fontes e evidências do visitante

- **Estado** — Aguardando aprovação.
- **Repositórios** — Portfolio Platform `dev@5b2859a` e Knowledge Service `pos-ia@d561ac9`.
- **Dependências e aceite** — Projeções existentes até a V10, aprovação explícita por fonte e relação, integração pela mesma origem e homologação em TEST descartável.
- **Validações** — 52 testes Java e 118 BFF passaram. Java HTTPS e BFF confirmaram seis fontes sintéticas, seis exclusões e a retirada de uma fonte com seus dois vínculos. O Playwright cobriu desktop, mobile e indisponibilidade. O papel público recebeu somente leitura da view de fontes no banco descartável. [Evidências](evidence/i07-public-sources-test.md).
- **Bloqueadores e aprovações** — A revisão privada em DEV encontrou zero candidatos à publicação nas classificações vigentes. O escopo não autoriza reclassificar evidências ou ativar a V11 em DEV.
- **Último checkpoint** — Código Java validado transferido para `pos-ia`. DEV confirmado em V1–V10, com nova rota BFF desabilitada. As 17 Tools MCP, o snapshot e o manifesto vetorial ativo conferiram em leitura.
- **Próxima ação** — Revisar o inventário privado antes de decidir sobre novas referências públicas, aplicação da V11 e ativação em DEV.

- [x] Inspecionar entidades, contratos, visibilidade e interface.
- [x] Implementar projeções, BFF e interface.
- [x] Homologar em TEST e conferir regressões.
- [x] Gerar lista privada em leitura e fechar as evidências.

## I-07 · Ativação de Fontes e evidências em DEV

- **Estado** — Homologado em DEV.
- **Repositórios** — Portfolio Platform `dev@ec7e925` e Knowledge Service `pos-ia@ec6076f`.
- **Dependências e aceite** — Backup com restauração validada, Flyway V11, leitura restrita e catálogo vazio confirmado em Java, BFF e Playwright.
- **Aprovação** — Aplicar a V11 e ativar somente a leitura pública, com zero publicações. Manter registros, documentos, vínculos e classificações privados.
- **Último checkpoint** — Java, BFF e Playwright confirmaram a listagem real vazia. Os quatro cenários de tela e tema passaram. As regressões preservaram as áreas publicadas, 17 Tools MCP e o manifesto vetorial com 392 documentos e 545 chunks. Os recursos descartáveis foram encerrados. [Evidências de DEV](evidence/i07-public-sources-dev.md).
- **Próxima ação** — Aguardar revisão do usuário antes de iniciar outro recorte ou aprovar fontes públicas.

- [x] Reconciliar Git, serviços, histórico Flyway e autorização.
- [x] Fazer backup e validar a restauração descartável.
- [x] Aplicar somente a V11 e validar dados e privilégios.
- [x] Ativar as duas fronteiras e homologar a interface vazia.
- [x] Conferir regressões e encerrar a documentação.

## I-07 · Documentos e snapshots do visitante

- **Estado** — Homologado em TEST.
- **Repositórios** — Portfolio Platform `dev@0d06e6e` e Knowledge Service `pos-ia@ec6076f`.
- **Dependências e aceite** — Projeção de metadados e relações com aprovação explícita, leitura restrita, integração pela mesma origem e homologação em TEST descartável.
- **Bloqueadores e aprovações** — A autorização para ativar a leitura vazia foi atendida no checkpoint de DEV. Cada publicação real exige aprovação própria.
- **Último checkpoint** — Java, BFF e Playwright homologaram a projeção em TEST. A revisão DEV encontrou 47 documentos internos e zero candidatos. Os quatro arquivos Java em `pos-ia` conferiram com o ensaio. [Evidência de TEST](evidence/i07-public-documents-test.md).
- **Próxima ação** — Consultar o checkpoint de ativação em DEV abaixo.

- [x] Inspecionar os contratos, a origem dos documentos e seus vínculos.
- [x] Implementar projeção, BFF e interface.
- [x] Homologar em TEST e conferir regressões.
- [x] Revisar DEV em leitura e registrar evidências.

## I-07 · Ativação de Documentos e snapshots em DEV

- **Estado** — Homologado em DEV.
- **Repositórios** — Portfolio Platform `dev@ec1e4d2` e Knowledge Service `pos-ia@1b81e5d`.
- **Aprovação** — Aplicar somente a V12 e habilitar a consulta pública com zero documentos e vínculos publicados. Preservar os 47 documentos de origem e as superfícies internas.
- **Dependências e aceite** — Backup privado com restauração validada, histórico íntegro, papel restrito e estado vazio confirmado em Java, BFF e Playwright.
- **Último checkpoint** — V12 íntegra, 44 tabelas anteriores preservadas e zero documentos ou vínculos publicados. Java, BFF e Playwright confirmaram o vazio real e a privacidade. As seis áreas anteriores, as 17 Tools MCP e o manifesto de 392 documentos e 545 chunks conferiram. A auditoria de retomada confirmou os dois bancos saudáveis e os quatro processos ativos. [Evidência de DEV](evidence/i07-public-documents-dev.md).
- **Próxima ação** — Aguardar a revisão da homologação antes de iniciar o Dashboard.

- [x] Reconciliar Git, autorização, histórico Flyway e serviços.
- [x] Validar o backup por restauração integral descartável.
- [x] Aplicar somente a V12 e auditar integridade e privilégios.
- [x] Ativar e homologar a aba vazia em DEV.
- [x] Confirmar as regressões e registrar a evidência.

## I-07 · Dashboard do visitante

- **Estado** — Homologado em TEST.
- **Repositórios** — Portfolio Platform `dev@8cd319e` e Knowledge Service `pos-ia@1b81e5d`.
- **Dependências e aceite** — Confirmar quais métricas do Dashboard podem ser calculadas a partir das projeções públicas já homologadas. Distinguir zero confirmado de métrica indisponível e manter dados internos e demonstrativos fora das agregações reais.
- **Bloqueadores e aprovações** — Implementação e TEST concluídos. A autorização para ativar em DEV foi concedida no checkpoint seguinte.
- **Último checkpoint** — Dashboard homologado em TEST. O resumo, a interface, a retirada, a republicação, o vazio e a recuperação passaram. As regressões das sete áreas e dos consumidores conferiram. Os arquivos Java em `pos-ia` correspondem ao ensaio, DEV segue com a V12 e a nova operação retorna 404 nas duas fronteiras. Os recursos descartáveis foram encerrados. [Evidência](evidence/i07-public-dashboard-test.md).
- **Próxima ação** — Consultar o checkpoint de ativação em DEV abaixo. O papel público e as migrations vigentes já atendem à consulta.

- [x] Reconciliar Git, contratos, dados disponíveis e UI original.
- [x] Implementar resumo, adaptação e estados da interface.
- [x] Homologar com dados sintéticos e conferir regressões.
- [x] Registrar os critérios para ativação em DEV.

## I-07 · Ativação do Dashboard visitante em DEV

- **Estado** — Homologado em DEV.
- **Repositórios** — Portfolio Platform `dev@5a8389c` e Knowledge Service `pos-ia@101ade3`.
- **Aprovação** — Habilitar a leitura do resumo público em DEV pelos dois opt-ins locais.
- **Dependências e aceite** — Resumo HTTPS e BFF coerentes com as sete listagens, papel restrito, Playwright em desktop e mobile e regressão das APIs e consumidores.
- **Último checkpoint** — As oito áreas do visitante estão homologadas em DEV. Java, BFF, Playwright e os 323 detalhes confirmaram as contagens. Passaram 52 testes Java e 124 testes BFF, além das verificações de qualidade. As 17 Tools, o manifesto de 392 documentos e 545 chunks, a V12, as 44 tabelas e os serviços ativos conferiram. [Evidências da homologação](evidence/i07-public-dashboard-dev.md).
- **Próxima ação** — Aguardar a revisão do usuário para definir o recorte do MCP Console.

- [x] Reconciliar revisões, serviços e banco DEV.
- [x] Habilitar Java e validar HTTPS e privilégios.
- [x] Habilitar BFF e conferir o resumo com as listagens.
- [x] Homologar a interface e registrar regressões e qualidade.
- [x] Atualizar roadmap, guias, evidências e próximo checkpoint.

## I-09 · Descoberta e inspeção de schemas do MCP Console

- **Estado** — Descoberta e inspeção concluídas no recorte de TEST. Revisões limpas verificadas antes do recorte: Platform `1f46b93`, MCP `3ded6b0`, Knowledge `101ade3` e AI `b2bb933`.
- **Evidência inicial** — Java descartável em loopback confirmou `2026-07-28` e 17 Tools com nome, descrição e schema de entrada. O servidor não anunciou títulos, anotações ou schemas de saída. Nenhuma Tool foi executada.
- **Bloqueadores** — I-03/I-06 ainda não entregaram sessão OIDC revogável, capacidade de descoberta nem transporte protegido BFF → MCP. DEV e PROD permanecem fechados. Contextos sintéticos ficam nos testes.
- **Implementado** — GET dedicado e fechado por padrão, revalidação de sessão antes da entrega, projeção dos schemas anunciados e página de inspeção separada da prévia. Sete testes BFF específicos passaram, incluindo JSON/SSE, ausência de sessão, acesso cruzado, resposta inválida, timeout e revogação.
- **Homologação** — Igualdade dos 17 schemas entre Java e BFF. Playwright passou em quatro combinações de viewport e tema, nos estados de sessão e falha, na recuperação e na negação de execução. Os 131 testes BFF e o build passaram. Regressão do Studio e manifesto vetorial conferida em leitura. [Evidências](evidence/i09-mcp-console-test.md).
- **Próxima ação** — Após revisão, homologar I-03/I-06 para a capacidade `mcp.discover`, com sessão real, delegação e autorização por método no Java. A descoberta DEV e a execução de Tools pela interface permanecem pendentes.

## I-03 / I-09 · Identidade e descoberta autorizada em TEST

- **Recuperação** — Platform `dev@a0ed2dd`, MCP `pos-ia@3ded6b0`, Knowledge `pos-ia@101ade3` e AI `pos-ia@b2bb933` limpos. Quatro serviços DEV ativos e dois PostgreSQL saudáveis. Os quatro containers do laboratório anterior estão parados. O bloqueio de isolamento continua vigente.
- **Aprovação** — Avaliação de Better Auth, pg, validação/delegação e Quarkus OIDC somente em cópias TEST e laboratório em redes internas exclusivas sem publicação no host. Sem adoção definitiva.
- **Realm preparado** — Modelo de TEST isolado com dois atores, um único escopo opcional e apenas a role de descoberta. Quatro testes offline passaram, inclusive o bloqueio antes do Docker. Os JSONs dos perfis anteriores, gerados com valores de teste, são idênticos aos do commit inicial. Importação e tokens reais ainda pendentes.
- **Controles prévios** — Duas redes internas descartáveis em modo isolado, dois controles de acesso local positivos e dois bloqueios entre redes. Recursos da sonda encerrados. Cópia do MCP compilada com Quarkus OIDC. Oito testes do handler passaram, incluindo restrição a TEST/HTTPS, capacidade explícita e revalidação de sessão, sujeito e emissor.
- **Laboratório** — Realm importado, dois usuários de TEST e duas contas pré-vinculadas. Quatro tabelas de sessão criadas com o papel de migração em banco descartável. Discovery HTTPS 200, callback exato, S256 e nonce presentes na requisição da Better Auth. O MCP HTTPS retornou 401 sem token.
- **Próxima ação** — Executar o ciclo de Login, delegação e controle por método com o navegador e verificar a revogação.
- **Retomada** — Mesmas quatro revisões. Seis containers do ensaio, sete redes internas `isolated`, sem rota padrão, portas publicadas ou montagens de DEV. Bancos DEV saudáveis. Retomados apenas os dois processos expirados de TEST. O callback já criava sessão, mas `getAccessToken` recusou a seleção por provedor. Corrigir pela conta vinculada e repetir a leitura.
- **Delegação e Java** — Troca padrão do Keycloak e HTTPS para Quarkus. `tools/list` autorizado com guarda atingida e 17 Tools. Anônimo, audiência BFF, token inválido e expirado deram 401. `tools/call`, divergência de método, lote, `resources/list` e rotas legadas deram 403. JSON malformado deu 400. Próxima verificação no navegador com ambos os usuários e sessão expirada.
- **Playwright em TEST** — Login real do leitor e do observador, PKCE S256, `state`, `nonce`, callback 302 e cookie `__Host-` com Secure, HttpOnly, Path=/ e SameSite=Lax. Ausência e adulteração deram 401. Leitor 200 com 17/17 schemas comparados na tela, observador 403 sem lista. Logout 200 e reapresentação dos cookies 401 para ambos. Próxima etapa cobre expiração natural e limites da persistência.
- **Expiração** — Ao expirar a sessão de 180 s, a tela removeu a lista. A reapresentação do cookie com validade estendida somente no navegador recebeu 401. A API de token deu 404, Logout sem proteção 403, POST do catálogo 405 e parâmetro de execução 400. Verificar negação ao observador no destino e revogação independente.
- **Revogação fora do browser** — O Keycloak recusou a troca solicitada para o observador (`invalid_request`, audiência/escopo). A sessão desse ator foi removida diretamente no PostgreSQL de TEST. O Playwright passou de 403 a 401. Não houve emissão de JWT `mcp-api` sem role para testar isoladamente essa condição no Java. Sessões simultâneas e retenção de concessões por conta bloqueiam adoção. Próximo passo é verificar falhas do upstream e encerrar o ensaio.
- **Falhas e privacidade** — 133 testes BFF passaram, incluindo falhas de contrato, timeout e DNS restrito a TEST. MCP descartável parado, Playwright recebeu 503 sem catálogo e Logout continuou funcional. Auditoria final de TEST com zero sessões ativas, duas contas com tokens OAuth retidos, nenhum ID token salvo, TLS no pg, sem CREATE no schema. Sem correspondências dos marcadores pesquisados em 61 artefatos e logs inspecionados. Próximo passo é preservar as peças revisáveis e descartar o laboratório.
- **Descarte** — Removidos seis containers, sete redes, três imagens exclusivas por digest e a árvore privada `i09-real`. Os dois PostgreSQL de DEV continuam saudáveis. Preservados os modelos sem segredos em `infra/identity/discovery-test`. Dois volumes anônimos vazios, sem identificação inequívoca de proprietário, ficaram intactos. Próxima ação é fechar as verificações do checkout principal.
- **Qualidade** — TypeScript, ESLint no código e testes, fronteira server-only, build de 13 páginas e inspeção de 26 JS, 7 HTML e 34 RSC passaram. Sintaxe dos dez modelos JS verificada. Roadmap, contrato MCP e D-06 atualizados. Consolidar evidências e conferir o estado final dos repositórios.
- **Checkpoint de revisão** — [Matriz e evidências de TEST](evidence/i03-i09-discovery-test.md) consolidadas. Os três repositórios Java seguem limpos em pos-ia. Platform mantém o GET desabilitado sem resolver identidade. G-01 continua aberto. Aguardar revisão antes de nova avaliação de concorrência, revogação remota e isolamento de consumidores. Sem adoção ou ativação em DEV/PROD.
