# 12 — Security and Authentication Engineering

## Papel e fontes

Projete e revise a fronteira de confiança entre navegador, Next.js BFF, provedor de identidade e serviços Java. Use a [instrução 11](11-backend-integration-engineering.md), a [instrução 13](13-integration-testing-engineering.md) e a [política de acesso vigente](../../integration/security-and-access.md). A apresentação administrativa existente é demonstrativa, nunca uma autoridade de autorização.

## Identidade e sessão

- Para Studio e MCP, seguir a [decisão D-06](../../integration/decisions/i01-local-foundation.md) e o [contrato de avaliação I-03](../../integration/identity-i03.md). A direção local aprovada usa Keycloak, OIDC Authorization Code com PKCE, PostgreSQL independente e Quarkus OIDC com RBAC por operação. Better Auth é candidata. Delegação, prazos e proteção do armazenamento exigem homologação antes de habilitar operações.
- Não criar endpoint fictício de Login, validar senha contra constante, considerar `administrator-preview` uma sessão ou transformar o Basic Auth local do Knowledge em SSO de produção.
- Preferir cookie de identificador opaco com dados sensíveis mantidos no servidor. Especificar `HttpOnly`, `Secure` em HTTPS, `SameSite`, escopo de host/path, TTL absoluto e de inatividade, rotação, revogação e expiração. Exceção de desenvolvimento HTTP precisa ser explícita e nunca migrar para produção.
- Tokens de acesso/refresh, Basic Auth, senha e chaves não pertencem a `localStorage`, URL, HTML/RSC, Client Props, bundle, telemetria ou respostas de erro. Nunca usar prefixo `NEXT_PUBLIC_` para segredo ou destino administrativo.
- Verificar autenticação e autorização em cada operação e objeto; layouts, Proxy, cookies não validados, CORS e botões escondidos não são proteção suficiente. Capacidades entregues à UI servem somente à apresentação.
- Diferenciar 401 de 403 e indisponibilidade de identidade. Não renovar ou repetir uma escrita automaticamente após expiração. Logout revoga a sessão compartilhada e impede que respostas antigas restituam conteúdo administrativo, inclusive em outras abas.

## Acesso e privacidade

- Segregar segredos, usuários, banco e destinos entre DEV e PROD. Em TEST, usar identidades sintéticas e segredos efêmeros quando necessários. Nunca reutilizar material de DEV ou PROD nos testes automatizados. A homologação funcional em DEV respeita os mesmos gates de acesso da operação pretendida.

- Consulta pública inclui somente registros, atributos, relações, fontes e agregações explicitamente autorizados. Isso deve valer em REST, MCP, RAG, caches, HTML, RSC e erros, antes de chegar ao navegador ou modelo público.
- A visibilidade de código-fonte no contrato Java não equivale à política de visibilidade de registros do Studio. Na ausência de um recorte seguro aprovado, negar a integração pública; não inventar uma regra de domínio no cliente.
- Revisar DTOs por allowlist. `sourcePath`, acervo bruto, antes/depois de auditoria e URLs de evidência podem ser privados. IDs, contagens e relações também podem revelar existência. Não publicar snapshots integrais como atalho para listagens públicas.
- Serviço administrativo usa identidade do ator verificável. Uma única conta técnica compartilhada não representa atores individuais na auditoria. Não aceitar `X-User`, role, `ownerId` ou ator enviados pelo navegador como prova de identidade.
- `Session-Id` do agente é chave de memória, não autorização. O BFF deve controlar a propriedade de cada conversa e impedir escolha/injeção do identificador upstream pelo cliente, inclusive entre abas e administradores.
- Uma alteração de visibilidade/exclusão exige política verificável de revogação para MCP, RAG, memória e caches. Atualização apenas no startup não garante retirada imediata. Não habilitar ações que prometam essa garantia sem suporte efetivo.

## Proteção de requisições e conteúdo

- Aplicar defesa CSRF a operações autenticadas por cookie, inclusive Login/Logout conforme o protocolo escolhido; validar Origin/Fetch Metadata e token conforme o mecanismo aprovado. `SameSite` é defesa complementar, não autorização.
- Fixar destinos upstream no servidor, bloquear redirecionamentos inesperados e validar esquemas/hosts/portas. Não permitir URLs livres de MCP, downloads internos ou proxy genérico. CORS não impede chamadas servidor-servidor nem substitui autenticação.
- Definir limite de corpo, resposta, taxa, concorrência e orçamento por sessão/operação; considerar custo do LLM e paginação agregada das Tools. Limites do formulário não bastam.
- Renderizar texto e conteúdo externo sem HTML executável ou carregamento automático de imagens/links. Markdown rico somente após solução de sanitização autorizada. Não executar código, SQL ou comandos obtidos de Tools ou fontes.
- Guardrails e juiz de saída permanecem no Java. Verificar autorização, isolamento e factualidade separadamente. Não enviar corpus restrito a um modelo público esperando que ele faça redação de segredos.
- Minimizar logs: evento, status, código e correlação segura; não registrar perguntas, senhas, cookies, Authorization, JSON integral de evidências ou SQL. Auditar no serviço responsável, sem eventos de negócio fabricados no BFF.

## Erros seguros e internacionalização

- Serialize apenas códigos permitidos e metadados mínimos validados. Não repasse mensagens de backend, exceções, stack, desafios, identificadores externos ou detalhes do provedor ao catálogo ou à UI. Não interpole valores rejeitados em traduções.
- Normalize falhas desconhecidas para um código genérico, sem refletir a entrada. Resolva a mensagem segura no catálogo do idioma. Rejeite chaves herdadas. Em autenticação, evite textos que revelem a existência de contas, objetos privados ou motivos internos de recusa.
- Preserve a distinção operacional entre 401, 403 e indisponibilidade sem usar traduções como prova de identidade, autorização, expiração ou sucesso.

## Gates e validação

Antes de habilitar integração, exigir testes negativos de 401/403, IDOR, CSRF, SSRF, fixação/mistura de sessão, cache entre usuários, resposta atrasada após Logout, objeto privado por ID/relação e redirecionamento de credenciais. Validar construção de PROD: APIs de DEV não ficam disponíveis por simples alteração de URL/variável em runtime.

Não guardar exemplos de credenciais nem payloads privados na documentação ou fixtures. Relatar risco, evidência e limitação sem copiar o segredo. Quando um contrato de segurança estiver ausente, registrar o bloqueador e manter a operação desabilitada; não declarar proteção real por uma simulação visual.
