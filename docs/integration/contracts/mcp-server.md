# Contratos observados — MCP Portfolio Server

Referência: `pos-ia`, commit `3ded6b0c47ce73e4b146046f135e1c695b75728d`. Java 25, Quarkus 3.40.1.1, extensão `quarkus-mcp-server-http` via BOM da plataforma. [Baseline](../README.md). Serviço de Tools determinísticas, sem LLM, banco ou catálogo local. Não há autenticação de produção observada.

## Descoberta autenticada em TEST

Na [cópia de homologação](../evidence/i03-i09-discovery-test.md), o GET de mesma origem exige sessão válida e `mcp.discover`. O BFF aceita apenas a identidade vinculada à sessão e troca o token por ator. O MCP aceita somente POST HTTPS em `/mcp`, com JWT do emissor de TEST, audiência exclusiva `mcp-api`, `azp=portfolio-bff`, role `tool-discoverer` e escopo `mcp-console`. A guarda exige concordância de método e versão para `server/discover` e `tools/list`. Não há autorização de execução. O token inicial e os headers do visitante não são encaminhados. O checkout Java original, o cliente AI e o transporte DEV permanecem inalterados. A rota do checkout Next permanece desabilitada.

### Dois consumidores em TEST

O [ensaio G-01](../evidence/g01-session-test.md) acrescentou uma identidade de serviço `portfolio-ai-test` com escopo `ai-read` e role `ai-catalog`. O cliente LangChain4j usado pelo AI inicializa o canal Streamable HTTP e lista as Tools. A guarda aceita para ele apenas `initialize`, `notifications/initialized` e `tools/list`. A tentativa do método de descoberta do Console retornou 403. A política do Console permanece limitada a `server/discover` e `tools/list` e exige o iniciador, role e escopo próprios. O cliente de controle do realm é separado de ambos.

O observador recebeu apenas uma role auxiliar de audiência em TEST. O JWT assinado e vigente com audiência `mcp-api` e escopo correto recebeu 403 no MCP. Isso fecha a negativa pendente do primeiro ensaio. A verificação local do JWT continua aceitando uma delegação válida após revogação no provedor até expirar. O contrato interno real de execução do AI não foi alterado ou homologado por esta prova de descoberta.

### Formulários da descoberta

O formulário usa `inputSchema` da resposta validada do BFF. Na revisão fixada, dez Tools recebem uma string obrigatória e sete recebem `{}`. Somente categoria de projeto e status de formação usam seletores de enum. `calculateExperienceDuration.area` permanece texto e é validado pelos dois valores aceitos pelo adapter. O limite de texto, a recusa de chaves extras e a checagem de caracteres são regras do BFF. O JSON Schema exibido mantém o conteúdo anunciado.

O formulário valida em memória. A troca de Tool, a atualização ou a expiração do catálogo removem seu rascunho. O Playground demonstrativo segue separado. A execução requer autorização real por Tool e objeto e nova validação no servidor. Consulte as [evidências dos formulários](../evidence/i09-mcp-forms-test.md).

### Consulta de projeto em TEST

O ensaio offline fixa a Tool `getProjectDetails` e valida o único argumento, `id`, com o adapter do I-05.2. A política de TEST exige sessão sintética vigente, capacidade `mcp.getProjectDetails.execute` e permissão para o ID canônico resolvido pelo servidor. O Java da revisão fixada converte o ID para minúsculas. A autorização é revalidada durante a consulta simulada e antes da entrega. `mcp.discover` cobre apenas descoberta. O resultado distingue `found=false`, detalhes válidos e falhas. O BFF gera a correlação e descarta a mensagem bruta do MCP.

A guarda Java do ensaio OIDC de descoberta rejeita `tools/call`. Na revisão original, a Tool recebe o ID e consulta o catálogo sem verificar a permissão do ator sobre o registro. A ativação com identidade delegada deve verificar o método, o nome da Tool e a concessão do ator para o ID canônico. A negação precisa preservar a privacidade do identificador. Consulte as [evidências da consulta simulada](../evidence/i09-mcp-project-trial-test.md).

### Autorização da consulta na cópia Java

Em TEST, o Quarkus exige mTLS no loopback. A guarda resolve o ator pela impressão digital da folha validada pelo TLS e consulta uma lista server-side de capacidades e IDs. Somente `getProjectDetails` pode executar, com `mcp.getProjectDetails.execute` e concessão para o mesmo ID canônico usado pelo Service. A guarda rejeita antes de consultar o catálogo. ID autorizado e ausente gera `found=false`. ID sem concessão recebe 403 com corpo vazio, independentemente de existir. Certificados do consumidor AI seguem uma política distinta e não podem executar esta Tool no ensaio. O mecanismo de TEST existe apenas no [modelo da cópia descartável](../../../infra/identity/mcp-project-test/README.md).

Para uma adoção real, a proposta é resolver permissões de um registro administrativo auditável de concessões mantido pelo serviço responsável pelo catálogo. A chave deve combinar `iss`, `sub`, a operação e o ID canônico. O MCP deve aplicar a decisão a partir da identidade delegada verificada e o serviço dono do objeto deve preservar a política no contrato de leitura. A associação por certificado estático prova a política local. A implantação requer decisão sobre armazenamento, revogação e propagação das concessões e homologação OIDC com Keycloak corrigido. [Evidência Java/BFF](../evidence/i09-mcp-project-authz-test.md).

### Validade de uma descoberta após revogação

O [ensaio de endurecimento](../evidence/g01-hardening-test.md) trata 35 s como alvo para `mcp.discover` em TEST. O protótipo anterior admite `exp - iat` até 60 s no BFF. A política proposta exige teto também no recurso, tolerância e relógios medidos, vínculo à sessão ativa e autorização atual antes de trocar, enviar e entregar a resposta. Sem nova delegação quando a sessão ou concessão ficar incerta. Descartar respostas tardias e exigir novo Login.

Medir separadamente revogação local, retirada da role, fim do SSO e validade do JWT já emitido. Avaliar introspecção sem cache positivo e negar em falha. Confirmar a capacidade vigente mesmo com token ativo. A identidade do AI mantém seu contrato próprio. Execução e administração permanecem fora deste aceite.

## Perfil de projetos públicos do Portfolio AI em TEST

O servidor nomeado `public-projects` usa `/mcp-public` na mesma JVM e conserva `/mcp` para o catálogo interno. A cópia com perfil `public-project-test` vincula consumidores a certificados mTLS verificados. A identidade pública acessa somente POST na superfície dedicada e a identidade interna mantém o catálogo das 17 Tools. O público recebe apenas `listPublicProjects(page)` e `getPublicProjectDetails(id)`. O perfil não aceita seleção de destino pelo chamador.

A listagem consulta `GET /api/v1/public/projects`, com páginas iniciadas em zero, tamanho fixo de 20 e saída contendo ID, nome e total público. O detalhe consulta `GET /api/v2/public/projects/{id}` e retorna ID, nome, resumo e tecnologias, quando aprovados na origem. O mesmo `found=false` cobre objeto inexistente, não publicado ou retirado. As Tools internas continuam com seus contratos e visibilidade próprios. [Evidências do I-10](../evidence/i10-public-projects-java-test.md).

## Transporte, descoberta e compatibilidade

O servidor usa Streamable HTTP no caminho `/mcp`; endereço e credenciais serão configuração exclusiva do BFF. A suíte [test_backend_e2e.py](https://github.com/SladeSouzaSantos/portfolio-ai/blob/b2bb933eb5faaeabddd8d605744aed8a58c30a64/scripts/test_backend_e2e.py) e a [homologação fixada](https://github.com/SladeSouzaSantos/portfolio-ai/blob/b2bb933eb5faaeabddd8d605744aed8a58c30a64/docs/HOMOLOGACAO-END-TO-END.md) registram este contrato:

1. Cada requisição é JSON-RPC 2.0 em HTTP POST, com ID correlacionável e `params._meta` contendo `io.modelcontextprotocol/protocolVersion=2026-07-28`, clientInfo e clientCapabilities.
2. Headers: `Content-Type: application/json`, `Accept: application/json, text/event-stream`, `MCP-Protocol-Version: 2026-07-28`, `Mcp-Method` correspondente ao método. Em `tools/call`, `Mcp-Name` corresponde a `params.name`.
3. `server/discover` verifica supportedVersions; `tools/list` obtém nomes/inputSchema; `tools/call` envia name/arguments. A suíte rejeita Mcp-Session-Id e não usa `initialize` ou `notifications/initialized`.
4. Resposta pode ser JSON ou SSE delimitado por eventos. Correlacionar resultado final pelo ID, distinguir notificações e erros; não confundir eventos SSE MCP com tokens de streaming do Portfolio AI.

O [transporte oficial 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) é por requisição e remove sessões protocolares/GET stream legados. A compatibilidade deve ser explicitamente implementada e testada. Não aplicar automaticamente o handshake de 2025, deduzir versão pela data da biblioteca ou usar uma sessão MCP como autenticação de administrador. Headers de metadados devem concordar com o corpo e ser construídos pelo BFF.

Na Fase 0, o wire vinha de fonte e teste histórico. A baseline confirma 17 Tools e catálogo sem cursor. I-05.2 valida o catálogo inteiro e rejeita paginação ou alteração de contrato até que haja uma nova homologação.

## Inventário das 17 Tools

Assinaturas são declarações Java, não schemas MCP fabricados. Enum values e required são confirmados pelo código e assertions da suíte; o schema efetivo vem de descoberta autorizada.

| Tool | Argumentos reais | Retorno declarado |
|---|---|---|
| `listProjects` | nenhum | List<ProjectSummary> |
| `findProjectsByTechnology` | `technology: string` | List<ProjectSummary> |
| `findProjectsByCategory` | `category: ProjectCategory` | List<ProjectSummary> |
| `getProjectDetails` | `id: string` | ToolResult<PortfolioProject> |
| `listExperiences` | nenhum | List<ExperienceSummary> |
| `getExperienceDetails` | `id: string` | ToolResult<ProfessionalExperience> |
| `findExperiencesByTechnology` | `technology: string` | List<ExperienceSummary> |
| `calculateExperienceDuration` | `area: string` | DurationResult |
| `listEducations` | nenhum | List<EducationSummary> |
| `findEducationsByStatus` | `status: EducationStatus` | List<EducationSummary> |
| `getEducationDetails` | `id: string` | ToolResult<Education> |
| `listCourseTracks` | nenhum | List<TrackSummary> |
| `listCompletedCourses` | `trackId: string` | List<Course> |
| `countCompletedCourses` | nenhum | String, contagem decimal |
| `getCompletedCourseStatistics` | nenhum | CompletedCourseStatistics |
| `listSkills` | nenhum | List<String> |
| `getSkillEvidence` | `skill: string` | ToolResult<Skill> |

Fontes imutáveis: [ProjectTools](https://github.com/SladeSouzaSantos/mcp-portfolio-server/blob/3ded6b0c47ce73e4b146046f135e1c695b75728d/src/main/java/dev/ia/tools/ProjectTools.java), [ExperienceTools](https://github.com/SladeSouzaSantos/mcp-portfolio-server/blob/3ded6b0c47ce73e4b146046f135e1c695b75728d/src/main/java/dev/ia/tools/ExperienceTools.java), [EducationTools](https://github.com/SladeSouzaSantos/mcp-portfolio-server/blob/3ded6b0c47ce73e4b146046f135e1c695b75728d/src/main/java/dev/ia/tools/EducationTools.java), [SkillTools](https://github.com/SladeSouzaSantos/mcp-portfolio-server/blob/3ded6b0c47ce73e4b146046f135e1c695b75728d/src/main/java/dev/ia/tools/SkillTools.java). Records/enums e Services estão registrados em [references.json](../references.json).

### Semântica a preservar

- ProjectCategory: PERSONAL, PROFESSIONAL, STUDY, CONTRIBUTION, UNKNOWN. EducationStatus: COMPLETED, IN_PROGRESS, PENDING_COMPLETION, INTERRUPTED, UNKNOWN, PLANNED, ABANDONED. Não limitar o contrato aos dois valores minúsculos da demo.
- Duração recebe área `software-development` ou `engineering`, une meses de calendário de vínculos sobrepostos, usa a última confirmação em períodos abertos e não mede senioridade/tempo exclusivo de tecnologia. DurationResult contém area, calendarMonths, experienceIds, limitation e propriedades calculadas years/months/formattedDuration.
- Estatísticas: total de IDs únicos concluídos, byProvider, byTrack **por ID de trilha** e limitation. O campo REST `byTrackId` é adaptado para `byTrack` no MCP. Trilhas sobrepostas não somam o total global.
- `ToolResult<T>={found,message,data}`. `found=false` é ausência de domínio, distinta de erro da ferramenta ou inexistência do nome da Tool.
- Skill contém skill, professional, projects, education e courseTracks, com IDs por contexto. Não é o DTO REST completo de evidências nem uma avaliação de proficiência. listSkills retorna somente o índice curado, não todo o vocabulário de habilidades.
- Listas retornam blocos `content[type=text]` para seus itens na baseline da suíte. Cada bloco pode conter JSON ou texto simples; contagem é texto decimal e detalhes são um bloco com envelope. Não tratar todo `content` como um JSON único nem assumir `structuredContent` disponível.

## Incompatibilidades das 10 ferramentas demonstrativas

| Demo atual | Divergência / adaptação necessária |
|---|---|
| listProjects / findProjectsByTechnology | `limit` é ilustrativo e não existe no schema real. Não enviar parâmetro extra; limites de visualização não alteram o resultado integral |
| listSkills | Não recebe `category`; devolve strings, não objetos name/category |
| findExperiencesByTechnology | Nome do argumento coincide; formato do resumo e semântica devem vir do DTO real |
| getSkillEvidence | `skill` coincide; resultado real usa found/message/data e IDs por contexto |
| getExperienceDetails | Demo usa experienceId; real exige `id` |
| findEducationsByStatus | Enum real uppercase e sete valores; mapear labels, sem inventar equivalência entre estados |
| countCompletedCourses | Sem argumentos; converter para exibição somente após validar contagem textual integral/segura |
| getCompletedCourseStatistics | Mapas/limitação reais diferem dos dados ilustrativos; não somar trilhas |
| calculateExperienceDuration | Remover startDate/endDate do executor integrado; real recebe `area` e devolve meses, não dias |

Sete nomes adicionais reais: findProjectsByCategory, getProjectDetails, listExperiences, listEducations, getEducationDetails, listCourseTracks e listCompletedCourses. Sua apresentação será uma tarefa posterior; esta fase não modifica o catálogo da UI.

## Erros, limites e acesso

KnowledgeGateway faz REST com connect-timeout 1000ms, read-timeout 3000ms, um retry de indisponibilidade após 200ms e circuit breaker (volume 4, proporção 0,5, janela de recuperação 5000ms). Services agregam páginas de até 100 e verificam totais, IDs duplicados e completude. O tempo de uma Tool não é necessariamente o de uma única chamada REST.

ToolExecution converte indisponibilidade/circuito aberto e erro de contrato em ToolCallException; no protocolo resulta em `isError=true`. Erro HTTP/JSON-RPC, Tool desconhecida, erro da Tool, lista vazia e found=false devem permanecer separados. Não transformar 503 em zero, falta de evidência ou fallback de fixture. Não repetir automaticamente uma execução por perda de resposta.

Todas as 17 Tools inspecionadas consultam dados, mas não há política de autenticação/autorização MCP por usuário observada. O Console integrado será administrativo por decisão do produto, com sessão e allowlist no BFF e proteção servidor-servidor. O agente público pode usar somente o conjunto de consultas cujo corpus/recorte tenha sido aprovado; nunca herda as capacidades administrativas do Console.

RepositoryAccessPolicy é pré-filtro para uma futura inspeção de código público no GitHub, não autorização de rede e não uma Tool de execução remota existente. Não disponibilizar acesso a código privado, comandos arbitrários, endpoint configurável pelo navegador ou schemas de Tools desconhecidas sem revisão.

## Testes e lacunas

**I-05.2.** A [sonda de TEST](../../../tests/integration/mcp-discovery-test.mts) usa o adapter server-side e é restrita a `server/discover` e `tools/list`. A revisão `2026-07-28` e os 17 schemas passaram em uma cópia Quarkus descartável de `3ded6b0`. Um segundo ensaio executou as 17 Tools dessa revisão por meio do adapter, com catálogo HTTP sintético e portas efêmeras de loopback. O ensaio confirmou também `found=false`, lista vazia e ausência de URLs de repositório e de fonte em um projeto com código privado. Fixtures cobriram JSON-RPC, SSE fragmentado com correlação, erros e cancelamento. O transporte padrão mantém o MCP desabilitado. A descoberta e a execução na 8083 aguardam autorização administrativa e proteção BFF → MCP. [Transporte Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http).

**Primeira ligação ao Console.** `GET /api/mcp/catalog` entrega o catálogo à página `/mcp-portfolio-server/catalog` em TEST. O handler rejeita query strings e origens cruzadas e usa somente `server/discover` e `tools/list`. O contrato JSON contém `version`, `tools` e `expiresAt` (prazo da sessão em milissegundos desde a época Unix). Cada Tool possui nome técnico, descrição e schema de entrada. Resposta privada sem cache, com ID de correlação. Sessão ausente ou inválida retorna 401 (`SESSION_REQUIRED`), expirou retorna 401 (`SESSION_EXPIRED`) e capacidade insuficiente retorna 403 (`ACCESS_DENIED`). A sessão é conferida antes da descoberta e revalidada antes da entrega. O handler da aplicação retorna 404 (`INTEGRATION_DISABLED`) até homologação de I-03/I-06.

O Java fixado anuncia somente `name`, `description` e `inputSchema`. O Console preserva as restrições presentes no schema, inclusive os enums de categoria e status. A Tool de duração anuncia `area` como string obrigatória, com valores indicados na descrição. O schema inspecionado mantém essa distinção; o adapter de execução ainda valida o domínio da área em I-05.2. Títulos opcionais, anotações e schemas de saída exigem revisão de contrato antes de serem exibidos. Nomes desconhecidos, duplicatas, cursor e campos de schema fora do contrato revisado falham de forma segura. A descoberta apresenta o conjunto anunciado dentre os nomes revisados. A API de execução do adapter mantém a exigência do catálogo completo.

`ToolCatalog` e o visualizador de schema são compartilhados com a prévia, que mantém seu próprio conjunto de dados e cenários. Busca usa nome e descrição, o filtro usa a existência de parâmetros e a ordenação usa o nome técnico. `ResultPanel`, execução, histórico e observabilidade de negócio dependem de autorização por Tool e objeto, política de conteúdo, limites e homologação do ciclo de sessão. [Evidências do I-09](../evidence/i09-mcp-console-test.md).

37 testes são relatados historicamente pelo README; fontes lidas incluem Services de projetos/experiências/educação/habilidades, RepositoryAccessPolicy e ToolExecution. A suíte distribuída verifica discovery, schemas, os 17 resultados e igualdade com REST; possui cenário explícito de Knowledge indisponível. Nenhum foi executado nesta fase.

Permanecem autenticação de produção, autorização por operação e objeto, recorte público consistente, orçamento global e descoberta administrativa no BFF. Tráfego DEV tem logging habilitado no MCP e precisa de revisão de privacidade antes da ativação.
