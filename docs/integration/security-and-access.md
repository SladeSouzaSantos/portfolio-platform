# Política de acesso e segurança da integração

**Status:** alvo arquitetural e gates de habilitação; não é mecanismo implementado. [Baseline](README.md), [instrução permanente 12](../instructions/system/12-security-and-authentication-engineering.md) e [política UI/UX do Studio](../../ui-ux/docs/portfolio-knowledge-service/docs/access-policy.md).

## Contextos de acesso

| Contexto | Consulta permitida no alvo | Operações | Situação atual |
|---|---|---|---|
| Visitante do Studio | Somente registros, atributos, fontes, relações e totais do recorte público aprovado | Pesquisa/inspeção; sem administração | Fixtures filtradas no cliente; contrato público real ainda ausente |
| Visitante do AI | Perguntas profissionais contra corpus e Tools explicitamente autorizados ao público | Uma geração por conversa própria, com limites | Java não autentica/isola propriedade do Session-Id; requer fronteira BFF e revisão do corpus |
| Administrador do Studio | Objetos/atributos autorizados, inclusive privados quando permitido | Apenas verbos, versões e invariantes suportados pelo Knowledge | Basic role admin local não é identidade compartilhada de produção |
| Administrador do Console | Schema e resultados autorizados de Tools aprovadas | Descoberta/execução das consultas permitidas | Não há autenticação MCP observada; proteger Console/BFF e canal interno |
| Identidade de serviço do agente | Recorte de leitura do Knowledge/MCP necessário à consulta pública | Recuperação e Tools de consulta aprovadas | Não deve herdar permissões de CRUD/auditoria do administrador |
| Prévia administrativa da UI | Apenas fixtures fictícias | Resultados ilustrativos sem persistência | Continua demonstrativa; jamais autoriza chamada real |

Permissões como consultar catálogo, gerir projeto ou executar uma Tool são **capacidades propostas de aplicação**, não claims/roles existentes nos três backends. A role real observada no Knowledge é `admin`; `reader` existe como identidade de teste para provar 403. A autorização de objeto e as regras de importados/vínculos permanecem no serviço.

## Quatro dimensões que não podem ser fundidas

1. Visibilidade do registro no produto público: requisito do Studio, sem campo/regra uniforme correspondente nos contratos atuais.
2. Visibilidade do repositório/código: `Project.visibility`, usada por CatalogService/MCP para ocultar URLs privadas, preservando descrição curada.
3. Visibilidade e nível de evidência: metadados de curso/claims/fontes, com associações declaradas, notas e referências potencialmente privadas.
4. Campos administrativos/pessoais: fonte bruta, paths, proveniência, actor e before/after de auditoria, sem autorização implícita por um registro ser público.

Não aplicar uma regra de descarte client-side nem assumir que `repositoryUrl=null` torna todo DTO público. Totalizadores, buscas e relações inversas também precisam do mesmo recorte. A política pública deve ser implementada pelo domínio e validada por testes negativos; o BFF aplica uma segunda minimização por allowlist. Não publicar snapshots integrais, SQL, acervo Base64 ou registros privados via Server Props/RSC.

## Identidade administrativa compartilhada proposta

Adotar um provedor de identidade confiável com OIDC Authorization Code + PKCE; BFF como cliente confidencial, com validação de issuer, audience, assinatura, state, nonce e redirect URI fixa. Provedor, biblioteca compatível, claims, durações e armazenamento ainda não foram escolhidos. Não instalar nem escrever um protocolo de autenticação artesanal nesta fase.

Login deve conduzir a um fluxo real do provedor, não usar a prévia visual como verificador de senha. Não selecionar fluxo de senha/ROPC ou transmitir o campo do modal ao Basic local silenciosamente. Qualquer adaptação futura da UX aprovada ao provedor será uma tarefa explícita, mantendo acessibilidade e as animações do modal.

Uma sessão opaca no BFF será reconhecida em Studio e Console, com dados e tokens mantidos no servidor. Cookie com escopo de host/path definido, HttpOnly, Secure em HTTPS e SameSite apropriado ao fluxo; rotação após autenticação/elevação, expiração absoluta/inativa e revogação verificável. Store compartilhado é necessário para múltiplas instâncias; memória de processo não é uma sessão de produção. Nenhum segredo/título de autorização em localStorage, URL ou bundle.

O servidor deve resolver capacidades em cada operação. Não confiar em `administrator-preview`, `displayName`, role recebida do cliente ou middleware de navegação. Logout revoga a sessão de ambos os módulos, encerra visualização restrita e invalida requisições em voo; respostas antigas não podem voltar a inserir dados em memória/caches da UI. 403 por operação preserva acesso ainda válido; 401 é tratado conforme estado de sessão confirmado, sem presumir que toda falha upstream seja expiração do navegador.

### Delegação aos serviços e auditoria

O Knowledge atual conhece apenas Basic local e SecurityIdentity. Não aceita automaticamente o token de um IdP escolhido pelo frontend. O MCP também precisa de política real de autenticação/autorização interna. O desenho final requer validação de identidade/token no backend ou canal confiável de delegação projetado pelos responsáveis Java.

Usar uma única credencial técnica `admin` no BFF para todas as pessoas registraria o mesmo ator nos eventos. Isso não atende à auditoria individual. Não contornar com `X-User` ou campo actor vindo do navegador. Um eventual bridge Basic exclusivamente DEV precisaria de escopo/isolamento próprio, sem persistência de senha, sem alegação de SSO e sem promoção a PROD; não é o plano de produção nem foi implementado.

## Proteções de fronteira

| Risco | Controle requerido para habilitação |
|---|---|
| CSRF com cookie | Defesa do mecanismo aprovado, Origin/Fetch Metadata e token quando aplicável; Login/Logout e mutações revisados. SameSite não basta isoladamente |
| SSRF/open proxy | Destinos definidos somente no servidor, allowlist de operação/método/campos, sem URL livre ou redirecionamento de credenciais |
| IDOR/presença privada | Autorizar objeto, atributos e relações antes da serialização; erro público uniforme quando necessário |
| Mistura de chats | BFF controla vínculo de sessão/conversa → chave upstream aleatória; cliente não escolhe Session-Id; limitação por conversa/aba e TTL |
| Abuso/custo | Limites de corpo, resposta, taxa, geração concorrente, número de conversas e orçamento de processamento; rate limiting persistente compatível com o deploy |
| XSS/conteúdo remoto | Texto inerte inicialmente; Markdown apenas com sanitização aprovada. Não carregar imagens, executar código ou abrir links não autorizados automaticamente |
| Cache/prefetch | Sem cache compartilhado de sessão/admin/chat; nenhuma credencial em chave pública; descartar estado restrito em Logout/revogação e respostas atrasadas |
| Vazamento em logs/erros | Logs de evento/status/correlação, sem perguntas, Authorization, cookies, fontes brutas ou SQL. Revisar logging MCP DEV habilitado |
| Confused deputy | Separar identidade administrativa e identidade de leitura do agente; o chat público não seleciona endpoints/métodos administrativos |

CORS atual do MCP permite o Inspector local e não constitui autenticação. O BFF não deve repassar Origin/Authorization do navegador indistintamente. Serviços Java, bancos, Ollama e providers ficam em rede privada; loopback de DEV não é um modelo de segurança de produção.

## Publicação, retirada e revogação

Uma atualização de catálogo pode ser lida imediatamente pelo MCP seguinte, mas o RAG só sincroniza no startup; memórias conversacionais podem reter conteúdo anterior. Não afirmar que um clique de ocultar/excluir revogou acesso globalmente. São necessárias evidências distintas de autorização do registro, snapshot, geração publicada, invalidação de cache e política para memórias afetadas.

Antes de habilitar edição de visibilidade/exclusão em integração pública, estabelecer uma estratégia no backend: revisão/recorte de publicação, status por consumidor e bloqueio seguro enquanto uma geração desautorizada ainda puder ser recuperada. Agendamento, eventos/outbox ou refresh são alternativas, não componentes presentes na baseline. Não compensar a lacuna com filtro textual no browser ou juiz LLM. Enquanto esse gate não passar, essas operações integradas permanecem indisponíveis.

## Decisões pendentes para segurança real

- IdP, biblioteca e store; TTL/rotação/refresh/logout e política de múltiplas abas/instâncias.
- Mapeamento de identidades/claims às capacidades e forma de delegação para Java/MCP, preservando ator individual auditável.
- Recorte público por registro/atributo/fonte, inclusive agregações e corpus/memórias; política de retenção e exclusão de chat.
- Limites de uso, budgets e operação segura em infraestrutura concreta; status verificável de revogação.
- Avaliação semântica e de segurança separada dos testes determinísticos. RAGAS foi excluído do escopo em [I-01](decisions/i01-local-foundation.md).

Referências de apoio: [OWASP Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html), [Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) e guias de autenticação/data security do Next.js instalado. São diretrizes, não prova de que os controles já estão implementados.
