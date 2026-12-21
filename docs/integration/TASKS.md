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

## I-03 · Segurança de sessões e delegação em TEST

- **Retomada** — Platform `9c906cc` e três checkouts Java limpos nas revisões do ensaio anterior. Bancos DEV saudáveis, laboratório anterior bloqueado e ensaio efêmero removido. Reutilizar os modelos de descoberta e provar isolamento antes dos testes. A simultaneidade, isoladamente, é permitida na avaliação.
- **Preparação G-01** — Sonda entre redes com dois positivos e duas negativas. A cópia Java compilou offline com Quarkus OIDC. Os modelos de TEST separam o Console do cliente de leitura LangChain4j e de um controlador de identidades. O OSV respondeu a 154 consultas Maven sem apontamentos. Validar os participantes em execução antes de autenticar.
- **Transporte e dependências** — Sete participantes isolados e dez redes verificadas antes do primeiro acesso. Cliente Streamable HTTP LangChain4j 1.19.3-beta29 com credencial própria recebeu 17 Tools e 403 em server/discover. O controlador separado recebeu 401 sem mapeamento administrativo. npm audit não apontou vulnerabilidades. Corrigir só o controlador e verificar novamente isolamento com Firefox.
- **Isolamento, JWT e rotação** — Oito participantes sem rota padrão, dez redes isoladas, sem portas no host nem volumes persistentes. Playwright com dois leitores da mesma conta em contextos independentes e observador sem acesso. Concessões distintas por sessão, zero campos de token na conta, oito usos concorrentes e uma rotação. JWT legítimo do observador com escopo e audiência corretos, sem a role, recebeu 403 no Quarkus. Leitor 200 na lista e 403 na chamada. Cliente LangChain4j repetiu a descoberta com sucesso. Prosseguir para ciclo de revogação e permissões.
- **Sessões e SSO** — Após reinício do BFF os contextos A e B mantiveram 200 e o observador 403. Logout local de A deu 401 no replay e preservou B. Revogação da conta por Better Auth devolveu 204, A e B passaram a 401 e o outro usuário continuou autenticado. Logout local deixou o SSO disponível. Logout confirmado no Keycloak exigiu nova autenticação interativa e a renovação falhou fechada. Próximo passo é verificar inatividade, teto absoluto, revogação de tokens e gestão pelo IdP.
- **Autorização e provedor** — Keycloak 26.8.3 exigiu `kc-admin-api` com o mapper da audiência administrativa, reservado ao controlador. Após renovação, retirar e repor a role mudou o catálogo de 200 para 403 e de volta a 200. Logout administrativo reduziu duas sessões SSO a zero. A renovação deixou os dois contextos com 401 sem afetar o observador. Limites de inatividade e absoluto simulados apenas nas datas do banco descartável deram 401. Próxima ação é medir os tokens residuais.
- **Concorrência HTTP e vida residual** — Oito GET simultâneos no Firefox deram 200 com 17 itens e o contador de rotações avançou uma vez. Leitura passiva não renovou atividade e o POST protegido atualizou o relógio. Nas revogações separadas de access e refresh, a introspecção deu inativo, a nova renovação foi negada, mas a validação local no MCP ainda aceitou a delegação até a verificação pós-expiração. Conferir revogação direta da delegação e reapresentação do refresh anterior.
- **Revogação e SCA** — Refresh anterior recusado com `invalid_grant`, a concessão afetada não renovou. Revogação direta do delegado deu introspecção inativa, mas leitura ainda aceita pelo Java a 26,679 s e rejeitada após expirar. Auditoria npm sem alertas. Triagem OSV estendida dos JARs do IdP e cliente Java retornou três alertas moderados. Dois fora das faixas publicadas para Keycloak 26.8.3, um aplicável a OpenTelemetry 1.62.0. Não adotar a imagem em DEV. Fechar evidências e descontaminar o diretório de TEST.
- **Retomada após a SCA** — Git confirma Platform `dev@9c906cc` e três checkouts Java limpos. Docker sem containers, redes, processos ou imagens exclusivas do G-01. Inventário original de volumes preservado, bancos DEV saudáveis e quatro portas em escuta. O laboratório encerrado não tem caminho de acesso a DEV. Restam somente as cópias privadas em `infra/identity/.local/g01`. Conferir os 12 modelos e o inventário contra essas cópias e concluir o descarte sem repetir a homologação.
- **Conferência dos artefatos** — Os 12 modelos `.in` correspondem às cópias de execução e a sintaxe JS foi conferida. `compile.log` confirma o pacote Java. `audit.json` e as respostas OSV sustentam as contagens do [inventário](evidence/g01-components.csv). O diretório ignorado continua isolado e sem processos. Acrescentar as licenças verificáveis antes da remoção.
- **Licenças** — Conferidas as 400 entradas npm instaladas e 154 coordenadas Maven da primeira consulta pelos metadados do lock e dos POMs, inclusive herança. Restaram 260 entradas suplementares sem POM local entre 361 inferidas de nomes de JARs. Registrar a cobertura e tentar resolver por metadados públicos antes do descarte, sem instalar artefatos.
- **Decisões e contratos** — Roadmap, D-06, I-03 e contrato MCP distinguem a avaliação da adoção. Registradas a proposta de DEV e a política por contexto. Sem laboratório ativo. Concluir o relatório com a triagem dos alertas e a verificação do descarte.
- **Descarte confirmado** — Propriedade confirmada pelo caminho absoluto, modelo Compose, inventário e ausência de links de redirecionamento. Removida somente a pasta ignorada `infra/identity/.local/g01`. Nenhum serviço, volume ou credencial de DEV alterado. Resta a consulta de licenças públicas e a revisão final da documentação.
- **Cobertura suplementar** — A consulta pública resolveu 235 das 260 licenças restantes. Detectadas ambiguidades de classificadores nativos, pontos e números nos nomes Maven. Validar os identificadores pelo POM e consultar o OSV somente para os corrigidos. Relatório de sessões e guia dos modelos já disponíveis, sem recursos de TEST em execução.
- **SCA concluída no recorte inventariado** — 915 linhas com licença declarada. Corrigidas 24 coordenadas e consultadas novamente sem novos apontamentos. Uma ocorrência aplicável à versão de OpenTelemetry segue aberta. [Relatório consolidado](evidence/g01-session-test.md) e [modelos](../../infra/identity/session-test/README.md) disponíveis. Sem recursos de TEST ativos. Conferir vínculos, privacidade dos artefatos e Git antes de encerrar.
- **Checkpoint final · revisão pendente** — Links locais, estrutura do CSV, checagem de marcadores privados e `git diff --check` passaram. Checkouts Java limpos. Sem recursos temporários do ensaio. G-01 aberto. Próxima ação exata após revisão é selecionar uma distribuição do Keycloak com correção verificável para CVE-2026-118259 e definir a janela residual aceitável para descoberta, antes de outro TEST. Sem adoção ou ativação em DEV e PROD.

## I-03 · Endurecimento final do G-01 em TEST

- **Retomada** — Platform limpo em `dev@1e4658b`, modelos `515cd6d`, três checkouts Java limpos nas revisões anteriores. Sem laboratório G-01 ativo. Confirmada a política aprovada de sessões por contexto, 15 min de inatividade, teto de 8 h, renovação sob demanda, rotação obrigatória e revogação individual e global. O alvo de 35 s para descoberta é experimental. Verificar distribuição e SCA antes de usar o IdP.
- **Distribuição** — A estável 26.8.3 no Quay, índice `sha256:d4b6ba7b426d96b94d4b47d631d6eaa435c86a4857785491522aec92c51bc222`, e a prévia de índice `sha256:c8093c1ed4661f3438b96880aade03fca5686b772a2adcfdb537fe6083d2e61d` incluem OpenTelemetry API 1.62.0. Nenhum IdP iniciado. Em `infra/identity/.local/hardening`, seguir com SCA estática e testes distribuídos isolados da rotação por meio de uma fixture, sem declarar aceite OIDC.
- **SCA estática e isolamento** — Trivy 0.77.0 verificado por SHA-256. No 26.8.3, 44 entradas de SO e 515 Java. 67 ocorrências em 38 IDs, três altas de SO e uma média no JAR 1.62.0. [Resultados](evidence/g01-keycloak-sca.json). Sonda de rede com dois positivos e duas negativas. IdP permanece desligado. Preparar duas instâncias Next com contas e concessões sintéticas para testar falhas independentemente do bloqueio.
- **Laboratório distribuído** — `g01-hardening` com PostgreSQL temporário, app e Firefox. Confirmados os dois segmentos internos isolados, sem rota padrão, portas no host ou volumes de DEV. Duas contas sintéticas, ACL de leitura para usuários e contas após carga, escrita por inserção nos eventos. Cópias da carga retiradas do app. Validar os dois processos Next e a renovação da inatividade apenas em leitura explícita.
- **Concorrência local validada** — Dois processos Next de produção em um container, um PostgreSQL via TLS e três perfis Firefox. Perfil sem sessão 401, observador 403, três concessões sintéticas distintas cifradas, teto gravado de 8 h. Doze leituras simultâneas em 3100 e 3101 com 200, uma rotação persistida e atividade atualizada apenas para o primeiro leitor. Build de TEST aprovado após correção do caminho do JSON. Seguem reinício, Logout e falhas no mesmo laboratório.
- **Logout local em TEST** — Reinício do processo 3101 preservou a sessão. Saída individual e global por botão validadas em três abas com Firefox, repetição do cookie recusada nas duas instâncias. A sessão B sobreviveu à saída individual de A e perdeu acesso na saída global. Apenas o observador permaneceu com sessão e 403. Próximo teste no mesmo projeto é a concorrência entre saída e renovação.
- **Corrida de Logout** — `race` passou. Durante a pausa posterior à emissão simulada no processo 3100, o Logout em 3101 retirou a sessão e a leitura pendente terminou em 401. Conferir a tentativa descartada nos eventos e interromper o worker antes e depois da emissão na cópia de TEST.
- **Falhas controladas** — Cinco sequências de eventos correlacionados. Uma persistência, um descarte por Logout, uma interrupção após reservar, outra após emitir e um erro simulado antes do UPDATE. Em ambos os encerramentos do worker, 401 na instância sobrevivente e após reinício, sem nova emissão. Ao final somente o observador. No mesmo laboratório, validar as chaves também no status e na saída global.
- **Chaves do ensaio** — Build com verificação da chave também em `status` e Logout global passou. Leitores A e B iniciaram na v1. Em 3101 a leitura migrou somente A para v2. Em 3100 com mínimo v2, A obteve 200 e B recebeu 401 no status e na leitura, sem painel. Anel separado do segredo de sessão. Retirada lógica em um processo, sem simular destruição física da chave. Conferir perda de leitura na tabela e expirações.
- **Recusa do banco e expiração** — Retirar temporariamente SELECT em `lease` no banco de TEST gerou 503 e painel ausente. O restabelecimento recuperou a leitura normal nas duas instâncias. Datas ajustadas só em TEST simularam inatividade e teto absoluto vencidos, ambos 401. Executar varredura de artefatos, logs, privilégios e eventos antes de descartar o laboratório.
- **Auditoria inicial** — Confirmados TLS do cliente pg, ausência de CREATE, usuários e contas somente leitura e eventos sem leitura ou alteração para o runtime. Dez estáticos, logs dos dois BFFs e saída Compose sem os marcadores pesquisados. Correlacionadas as cinco reservas por UUID. Próxima ação é confirmar erro real de persistência com ACL temporária após emissão simulada.
- **ACL de bloqueio** — Ao retirar UPDATE de toda a tabela de sessões, a leitura falhou antes da reserva com 503. O log do PostgreSQL indicou permissão negada em `session`. As cinco sequências de rotação permaneceram intactas. Testar o privilégio na coluna `updatedAt` para o bloqueio de linha e então a negativa de persistência.
- **Persistência e recuperação comprovadas** — Com UPDATE apenas de `session.updatedAt` para bloqueio, emitir e em seguida negar UPDATE em `lease` no PostgreSQL real de TEST produziu 401 e exclusão da sessão. Confirmada a ACL negada. Após restaurar a permissão e novo Login, outros 12 pedidos tiveram uma rotação. Auditoria final sem marcadores, sete reservas, duas persistências em instâncias distintas. Modelos sanitizados em `infra/identity/hardening-test`. Conferir propriedade, descartar recursos do ensaio e fechar evidências.
- **Descarte Docker** — Removidos os três containers e duas redes de `g01-hardening` e as imagens exclusivas Node e Playwright, sem limpeza global. Inventário idêntico dos oito volumes e ambos os PostgreSQL de DEV saudáveis. Conferir remoção da pasta privada e concluir a documentação de reprodução.
- **Pasta privada removida** — Caminho, projeto, ausência de redirecionamentos e correspondência do lock confirmados antes do descarte. A pasta de trabalho deixou de existir. [Guia dos modelos](../../infra/identity/hardening-test/README.md) disponível. Sem recursos temporários ativos. Documentar a análise da janela residual e conferir consistência final.
- **Limite e revisão** — [Relatório](evidence/g01-hardening-test.md), roadmap, contrato e decisões atualizados. Alvo de 35 s ainda sem comprovação. O modelo anterior aceita duração de até 60 s, e o aceite observado após 26,679 s não limita novas emissões. Documentados introspecção, autorização vigente e ensaios necessários. Sem recursos ativos de TEST. Próxima ação é validar integridade dos artefatos e o estado Git.
- **Revisão final · G-01 aberto** — 4/4 testes offline de identidade, inclusive `ISOLATION_REVIEW_REQUIRED`. Conferidos 24 arquivos, 110 vínculos locais, sintaxe de oito módulos, lock, contagens da SCA e `git diff --check`. Checkouts Java limpos. Sem recursos temporários do ensaio. Próximo passo exato é verificar no manifesto e nos componentes de uma distribuição mantida a correção de CVE-2026-118259, reavaliar os alertas altos e repetir a SCA antes de retomar OIDC real em dois BFFs. Sem adoção ou ativação em DEV ou PROD.

## I-09 · Formulários da descoberta MCP

- **Contrato recuperado** — `dev` limpo na retomada. Evidência do catálogo confirma 17 Tools, 10 entradas com uma string obrigatória e 7 sem campos. Dois enums são anunciados. O domínio de `area` é uma regra do adapter, com descrição no wire. Próxima ação é ligar a validação local ao catálogo já autorizado sem criar caminho de execução ou alterar a prévia.
- **Formulários implementados** — A descoberta abre um formulário por Tool com os campos do schema aprovado. Cliente e servidor compartilham a validação de argumentos. A revisão do catálogo, as permissões e o transporte continuam no servidor. Próxima ação é testar as 17 formas e as negativas.
- **Checks locais** — 16/16 testes MCP, incluindo as 17 formas com fixtures, igualdade da validação com o adapter e dez negativas. TypeScript e ESLint direcionado passaram. O build passou pelo binário Next instalado após Corepack não resolver o servidor do Yarn. Corrigida a chave duplicada entre formulário e schema revelada ao alternar Tools no navegador. Próxima ação é confirmar o ensaio com a fixture de rede e revisar os artefatos.
- **Homologação do recorte** — 17 formulários validados em cada combinação de desktop, mobile e temas claro e escuro no Playwright. Confirmados rascunho descartado ao atualizar, painel removido na expiração e ausência de requisições MCP durante a validação. Artefatos públicos aprovados. [Evidências](evidence/i09-mcp-forms-test.md). G-01 aberto e execução depende de autorização real. Próximo checkpoint continua sendo o provedor corrigido, sem novo incremento neste recorte.

## I-09 · getProjectDetails em TEST

- **Limite confirmado** — A guarda Java homologada autoriza descoberta e recusa `tools/call`. A implementação original de `getProjectDetails` resolve o ID no catálogo, sem autorização por ator e objeto. Seguir com transporte simulado em memória e interface num ensaio descartável, sem rota de execução no produto. Autorizar por capacidade específica e ID canônico em TEST. G-01 aberto.
- **Fluxo de TEST implementado** — Entrada server-side dedicada com transporte injetado e guardas de ambiente, sessão, capacidade e ID antes do transporte e da entrega. A apresentação reaproveita formulário, visualização JSON e Motion do Console. Sem rota no produto. Próxima ação é rodar a matriz de negativas e o ensaio de navegador.
- **Retomada** — `dev@c010983`, alterações locais preservadas. Resultado recuperado de 22/22 testes MCP e TypeScript sem erros. O aplicativo descartável ficou em `.next/i09-project-trial`, mas o navegador não alcançou o listener da execução restrita. Reusar a fixture e verificar o loopback do host, após o que faltam evidências, revisão e descarte.
- **Critério de autorização registrado** — Contrato, roadmap e evidência distinguem a política simulada no servidor da autorização Java ainda pendente. A segunda tentativa de navegador bateu no bloqueio de instância do Next. O processo antigo foi encerrado antes da nova tentativa single-instance na porta 3220.
- **Isolamento do build** — Identificada colisão do diretório temporário sob `.next` com a limpeza do build principal. Instância anterior encerrada. O aplicativo de TEST foi recriado em uma pasta ignorada fora de `.next`, no loopback, com sinalização de hidratação para o Playwright.
- **Navegador validado** — Playwright concluiu 1440 px em tema claro e 390 px em tema escuro no Next descartável com transporte MCP em memória. Passaram argumento inválido sem envio, detalhe estruturado e JSON, acesso negado, ausência, resposta inválida, timeout, cancelamento e nova consulta, além de correlação entre resposta e painel. Encerrar a instância, descartar apenas as pastas do ensaio e conferir o build do produto.
- **Encerramento** — Build principal passou após isolar o aplicativo de TEST fora de `.next`. Artefatos públicos e manifesto aprovados. A rota MCP do produto continua restrita à descoberta. Servidor descartável encerrado e pasta removida. [Evidência final](evidence/i09-mcp-project-trial-test.md). G-01 aberto e consulta real pendente de autorização efetiva por Tool e objeto no Java.

## I-09 · Autorização Java de getProjectDetails em TEST

- **Inspeção** — Platform `dev@6b60065` e MCP `pos-ia@3ded6b0` limpos. `ProjectTools` repassa o ID a `ProjectService`, que normaliza e consulta o Knowledge. A guarda OIDC anterior é de descoberta e rejeita execução. Em cópia descartável, verificar identidade por mTLS com CA efêmera e vincular a política a impressões digitais de certificados emitidos em TEST. Permissão do objeto vem de uma lista server-side explícita. OIDC real e a fonte definitiva das concessões permanecem pendentes.
- **Guarda Java implementada** — O template de TEST restringe o servidor a HTTPS loopback, certificado de cliente obrigatório, método e rota fixos. A identidade vem do certificado autenticado e as permissões ficam no servidor. A concessão por projeto é checada antes do catálogo. O fluxo do AI tem conjunto próprio de métodos. A cópia de `3ded6b0` está sendo empacotada offline com as dependências já instaladas.
- **Java e BFF comprovados em TEST** — Maven offline empacotou a cópia com sucesso. A matriz em HTTPS mTLS rejeitou ausência de certificado, identidade sem concessão, acesso cruzado, descoberta sem execução, uso de AI para executar, método divergente, rotas alternativas e argumentos inválidos. Zero consultas ao Knowledge antes das autorizações positivas. O adapter recebeu o detalhe do Java e a ausência autorizada, com correlação preservada nas três requisições de cada caso e links privados suprimidos. Próxima etapa é apresentar as duas respostas validadas no painel de TEST.
- **Regressões e apresentação aprovadas** — 12/12 testes Java focados. O painel exibiu no Playwright as duas respostas reais do Java recebidas pelo adapter, por reprodução dos resultados sanitizados, em 1440 px claro e 390 px escuro. Conferidos resultado estruturado, JSON, correlação e troca para ausência sem reter o detalhe anterior. TypeScript passou depois de ajustar as anotações do runner. Encerrar o visualizador e descartar a cópia e o material efêmero.
- **Encerramento em TEST** — Cópia, visualizador e material TLS descartados após conferência de propriedade e listeners encerrados. [Matriz Java e BFF](evidence/i09-mcp-project-authz-test.md) e [modelos](../../infra/identity/mcp-project-test/README.md) disponíveis. A fonte definitiva de concessões, a interoperabilidade com OIDC real e o G-01 continuam pendentes. Checkouts originais e ambientes de aplicação fora do ensaio.

## I-10 · Portfolio AI público em TEST

- **Contrato e auditoria inicial** — Platform `dev@10e75a7`, AI `b2bb933`, MCP `3ded6b0` e Knowledge `101ade3`, checkouts limpos. `POST /portfolio` aceita texto e `Session-Id` de memória, sem ownership no Java. O snapshot semântico interno e as Tools não consomem as projeções públicas homologadas. Filtro de geração do vetor não é filtro de autorização. G-01 e I-09 preservados. Próxima ação é integrar o fluxo de TEST ao adapter e verificar o inventário agregado do índice sem acessar conteúdos.
- **Inventário somente leitura** — PGVector confirmou uma geração ativa, 392 documentos e 545 chunks. Knowledge confirmou 28/28 projetos na projeção pública, zero fontes públicas e zero de 47 documentos de origem na projeção documental. A leitura contou tipos e registros em transações READ ONLY, sem retornar textos, IDs ou hashes. O fluxo de TEST já reutiliza o adapter, o compositor, o histórico visual, o indicador e o botão de cópia. Próxima etapa é testar ownership, falhas e navegador.
- **Playwright concluído** — Em 1440 px claro e 390 px escuro, passaram composição, históricos e correlação, entradas rejeitadas sem POST, texto inerte, timeout, resposta inválida, indisponibilidade, espera interrompida, descarte da resposta tardia e recuperação após Nova conversa. A conferência de origem da fixture usa o Origin explícito e pathname fixo, compatíveis com a URL interna que o Next atribui ao Request. No produto nenhuma rota de chat foi adicionada. Seguem build e inspeção de artefatos.
- **Encerramento em TEST** — 12 testes, Playwright em duas combinações de viewport e tema, TypeScript, ESLint, build e artefatos públicos aprovados. Fixture e servidor descartados. [Evidência](evidence/i10-chat-trial.md) e [proposta de corpus e sessões](portfolio-ai-public-i10.md) publicáveis. Próxima decisão é revisar o perfil público Java e sua origem de dados antes da execução real. G-01, I-09 e os checkouts Java preservados.

## I-10 · Recuperação pública Java

- **Escopo recuperado** — Platform `dev@55a338e`, MCP `3ded6b0`, AI `b2bb933` e Knowledge `101ade3`. O Knowledge já tem projeções v1/v2 com filtragem na origem e detalhe 404 para ausente/retirado. O Quarkiverse 2.0.1 traz servidores MCP nomeados na mesma JVM. Vamos usar uma superfície exclusiva de TEST, mTLS por identidade de serviço e duas Tools sobre as projeções existentes. O agente público de TEST usará o cliente LangChain4j com modelo determinístico, sem entrar no agente interno ou iniciar ingestão.
- **Recorte compilado** — Os pacotes offline do MCP 3.40.1.1 e Knowledge 4.0.1 passaram no perfil descartável. O MCP tem servidor nomeado `/mcp-public`, identidade mTLS específica, duas operações fixas e DTOs reduzidos. O cliente público do Portfolio AI usa o catálogo esperado e um provedor de Tools restrito. Os checkouts originais ainda estão intactos. Próximo passo é validar o tráfego sobre os serviços e a retirada de publicação.
- **Serviços e negativas** — PostgreSQL descartável com TLS/SCRAM e seis projetos publicados na fixture. Leitor sem SELECT da tabela inteira, com SELECT da projeção. Knowledge respondeu 200 com validação da CA e o MCP anunciou rotas nomeadas separadas. A sonda Java/HTTPS passou 12 negativas e a rejeição sem certificado. A primeira sonda Windows com Schannel não completou TLS com essa CA; a comprovação usou Node com confiança explícita. A suíte LangChain4j continua em execução.
- **Separação da orquestração** — O `AiServices` padrão selecionou a fábrica Quarkus, que exige CDI e geração prévia da interface. Para evitar iniciar o agente interno no ensaio, o contexto público usa `ChatModel`, especificações e `McpClient` reais com uma chamada de Tool limitada e um modelo determinístico. Sem alteração no agente interno. O pacote padrão do MCP também está sendo compilado em cópia separada para verificar que a superfície de TEST fica fora da execução normal.
- **Contrato real de ausência** — O modelo determinístico executou listagem e detalhe publicado via MCP, mas a negativa falhou porque o Knowledge usa `application/problem+json` no 404. O adapter agora exige `RESOURCE_NOT_FOUND` nesse meio e continua exigindo JSON normal no sucesso. A rota pública também passou a negar cabeçalho Origin. Recompilar e repetir a matriz, inclusive a retirada no catálogo descartável.
- **Retomada e matriz corrigida** — O `TASKS.md` fica no Platform. Git e diffs dos três checkouts Java originais seguem limpos. Recuperados o build do perfil padrão com rota pública 404 e o build corrigido de TEST. O MCP recompilado passou 13 negativas HTTP e rejeição sem certificado. A suíte LangChain4j passou em listagem, detalhe publicado, ausência e catálogo interno de 17 Tools com modelo determinístico. A fase de falhas foi reservada. Próximo passo é retirar um projeto sintético e depois substituir somente a origem de TEST pela fixture de falhas.
- **Retirada comprovada no Java real** — A publicação de `studio-test-02` foi retirada somente no container identificado. O total passou de seis para cinco, a primeira consulta já omitiu o ID e o detalhe ficou indistinguível de um ID inexistente. O teste reutilizou o MCP real e o mesmo cliente LangChain4j. Próxima ação é a fase de erros na origem sintética com TLS.
- **Transferência conferida** — Os quatro arquivos de perfil MCP e os dois do Portfolio AI foram copiados para `pos-ia` após checar branches, commits e destinos livres. Os seis hashes coincidiram com as cópias. Knowledge permanece limpo. Sem stage ou commit. A matriz de falhas está em execução antes de descartar o laboratório.
- **Matriz de falhas aprovada** — O MCP real recebeu três respostas da origem sintética autorizada no mesmo endereço do Knowledge de TEST. Contrato inválido com canário privado, timeout de leitura e HTTP 503 falharam como erro de Tool, sem entregar corpo, sem nova chamada e abaixo do limite do cliente. Sucesso e retirada foram comprovados em fase separada com o Knowledge real. Segue descarte.
- **Encerramento do recorte estruturado** — Processos, container, rede e pasta de TEST removidos. Os volumes conservaram o mesmo inventário e Knowledge e Vector de DEV seguem saudáveis. [Evidência consolidada](evidence/i10-public-projects-java-test.md) e [plano de RAG público](portfolio-ai-public-rag-plan.md). G-01, I-09, o chat e o índice interno continuam preservados. Próximo checkpoint é revisar o contrato de snapshot público e a política de invalidação em TEST, com sessão e custos ainda pendentes.

## I-10 · Snapshot público segregado

- **Referências recuperadas** — Platform `dev@90eebfd`, Knowledge `101ade3`, AI `b6195c6` e MCP `85c4593`, sem alterações locais. O recorte usa exclusivamente ID, nome, resumo e tecnologias da projeção v2 aprovada. Decisão de TEST é usar revisão monotônica transacional além do hash, para impedir que uma versão retirada volte a valer após republicação idêntica. O perfil REST, certificado e papel JDBC de snapshot serão exclusivos. Próximo passo é implementar em cópias descartáveis.
- **Implementação e privilégios de TEST** — A cópia Knowledge compilou. Aplicada V13 na localização separada e apenas no PostgreSQL descartável; revisão inicial 1 e seis projetos publicados. O papel do snapshot lê `summary` e foi negado em `technical_summary`, na tabela de projetos e em UPDATE da revisão. Consumer Java tem parser estrito, conferência independente dos digests e revalidação por HEAD + If-Match. Próxima etapa é a matriz sobre o serviço real.
- **Primeira matriz HTTP** — mTLS e isolamento por papel passaram. Também passaram resposta byte a byte, HEAD vigente, estabilidade diante de campos internos e alteração de resumo. O 412 real usa Problem Details seguro em vez de corpo vazio. Ajustada a asserção para verificar ausência de documentos e hashes. Restaurar apenas o resumo sintético e completar a matriz.
- **Matriz real aprovada** — O Knowledge e PostgreSQL descartáveis confirmaram mTLS, negativa cruzada, HASH estável em alterações internas, resumo atualizado, aprovação de projeto, rollback, retirada, 412 e republicação com novo ETag mesmo sob conteúdo idêntico. O catálogo vazio retornou 200 e voltou a servir após nova publicação. O AI compilou offline. Próxima ação é validar os snapshots reais no consumidor Java e verificar adulterações.
- **Consumer Java aprovado** — Três testes JUnit com Knowledge real de TEST e respostas capturadas. Aprovada a verificação de envelope, digests, HEAD vigente, 412 para versão antiga, snapshot vazio e recusa do certificado interno. Adulterações em conteúdo, origem, tipo de schema, ID, campos extras, chaves duplicadas e bytes após JSON falharam. Próximo passo é transferir os arquivos exatos e descartar a infraestrutura.
- **Transferência confirmada** — Seis arquivos do Knowledge e quatro do Portfolio AI transferidos para `pos-ia` após conferir branches, revisões e destinos livres. Hashes iguais aos da cópia homologada. MCP sem mudanças. Nenhum stage ou commit.
- **Encerramento** — Cópia Java, banco, rede e material TLS efêmeros removidos. Volumes preservados e Knowledge/Vector DEV saudáveis. [Contrato](contracts/public-project-snapshot.md) e [evidências](evidence/i10-public-snapshot-test.md) atualizados. G-01 aberto. Próximo passo sujeito a aprovação é homologar separação do índice público, troca de geração e bloqueio de recuperação após retirada usando dados sintéticos.

## I-10 · Indexação vetorial pública segregada

- **Referências e desenho** — Platform `dev@05012ed` e AI `pos-ia@4f23aeb` limpos. Snapshot público e controle transacional do PGVector interno conferidos. O recorte usa o splitter existente, manifesto e troca transacional próprios, leitor restrito e revalidação antes da recuperação e da entrega. Próximo passo é implementar e preparar o PostgreSQL descartável, sem tocar nos bancos DEV.
- **Implementação na cópia AI** — Pipeline e IDs determinísticos com proveniência por campo, transação para troca da geração, manifesto validado, credenciais distintas e contexto de conversa ligado à geração. Próxima ação é executar a matriz com o Knowledge real, mTLS e PGVector descartável.
- **Laboratório e primeiro resultado** — PostgreSQL 17.12/PGVector 1.0.0 em tmpfs, TLS `verify-full`, porta local e Knowledge 4.0.1 com mTLS. Permissões cruzadas e recuperação inicial passaram. A primeira matriz parou porque o resumo sintético excedia o limite de 2.000 caracteres da V8. Resumos ajustados ao contrato; nova execução verifica escrita parcial, troca concorrente e retirada em voo.
- **Matriz real aprovada** — 2 testes JUnit sem falhas nem skips. Certificado interno recusado, papéis separados, recuperação PGVector, troca concorrente, rollback após lote gravado, retirada antes da consulta e antes da entrega, descarte da memória, republicação, catálogo vazio e falha fechada. Próxima ação é a regressão Java e a transferência dos arquivos verificados.
- **Transferência, regressão e volumes** — Cinco arquivos validados transferidos para AI `pos-ia` com hashes iguais aos da cópia. Knowledge e MCP limpos. Ciclo Maven do projeto passou em 45 testes offline e deixou 9 opt-in sem execução nessa rodada. Processo, container e rede descartáveis encerrados. Os oito volumes anteriores seguem presentes e os dois PostgreSQL de DEV continuam saudáveis.
- **Encerramento** — Cópias e material TLS do ensaio descartados. [Evidências](evidence/i10-public-vector-test.md), contratos, roadmap e [plano](portfolio-ai-public-rag-plan.md) atualizados. G-01 aberto e chat desabilitado. Próxima ação depende de aprovar provedor, versão do modelo, conjunto público de avaliação e orçamento para testar embeddings reais em TEST.

## I-10 · Recuperação semântica com embeddings reais

- **Retomada** — Platform `dev@a46766c`, AI `pos-ia@18cae5a` e Knowledge `pos-ia@51fc680` limpos. Ollama CLI 0.40.22 instalado e manifesto do qwen3-embedding:0.6b presente no cache. Serviço padrão inativo. GPU GTX 1650 de 4 GiB e 31,82 GiB de RAM física. Próximo passo é congelar julgamentos e preparar instâncias em loopback com dados descartáveis.
- **Conjunto e protocolo congelados** — 24 projetos públicos sintéticos, um registro retido e 24 perguntas pt-BR com relevância manual. SHA-256 da fixture antes das medições: 8522019225178b6f34030fa91e3ef232866adbc50eb8e33dd4d5a61092c3d608. Comparar consulta direta e instrução do Qwen com o mesmo índice. Buscar 10 chunks, deduplicar por projeto e medir K=1, 3 e 5 com latência por turno. Knowledge compilou e PostgreSQL/PGVector 17.12/1.0.0 está pronto em tmpfs.
- **Pré-validação do modelo** — Ollama servidor 0.40.22 em 127.0.0.1:19577 e nuvem desabilitada. Somente o manifesto e os blobs do Qwen local foram copiados após verificação dos digests. SHA-256 do manifesto d84267e5df12e19a8be357ab23b88966d61137226724f399707dee270cebccd3, Q8_0, 595,78 M parâmetros, dimensão nativa 1.024 e CUDA detectado na GTX 1650. Avaliação Java e telemetria iniciadas.
- **Matriz semântica comprovada** — JUnit opt-in 1/1. Os 72 chunks de 24 projetos foram indexados com Qwen real. No top 3, as duas variantes tiveram 23/24 perguntas com acerto; direta com MRR 0,9583 e P95 854 ms. Retirada bloqueada antes de entregar e durante tentativa de leitura com geração anterior. Três chunks ainda visíveis no banco de TEST até a reconstrução, zero depois. Próximo passo: verificar métricas independentemente, guardar evidências e executar regressão offline.
- **Evidências e encerramento** — Métricas e percentis de 48 rankings recalculados independentemente. Regressão offline com 45 testes aprovados e 10 opt-in fora da rodada. Fixture e teste no AI conferidos com hashes das versões testadas. Processos, container, rede, cópias e material de TEST removidos. Volumes e bancos de DEV saudáveis, manifesto original do modelo preservado. [Evidências](evidence/i10-public-semantic-test.md), [dados](evidence/i10-public-semantic-results.json) e [plano](portfolio-ai-public-rag-plan.md) atualizados. Próxima revisão: conjunto independente com consultas sem resposta, textos longos e política de invalidação distribuída, antes de habilitar qualquer chat. G-01 aberto.
- **Conferência de retomada** — Git e arquivos novos conferidos nos quatro repositórios. Fixture transferida coincide com o hash registrado antes da avaliação; 48 rankings e documentação presentes. Nenhum recurso do ensaio ou teste pendente para este recorte. Alterações seguem sem stage.
