# I-03.1 — Identidade administrativa e delegação

**Estado em 15/12/2026** · Contrato proposto para avaliação local a partir de `dev@2ba1aeb`. A [decisão D-06](decisions/i01-local-foundation.md) aprova a direção técnica. Better Auth continua candidata. Este incremento prepara a avaliação, sem provisionar infraestrutura, emitir tokens ou habilitar rotas. Consulte [versões, fontes, topologia e configuração](identity-lab-i03.md) e o [roadmap](roadmap.md).

**Atualização de 19/12/2026** · O [ensaio restrito de I-03/I-09](evidence/i03-i09-discovery-test.md) demonstrou Login real, sessão em PostgreSQL e autorização de descoberta, somente em cópias de TEST. A autorização de avaliação não inclui adoção. A sessão BFF foi revogável, mas a concessão OAuth é mantida por conta. Não há garantia de exclusão entre sessões, revogação do SSO ou rotação concorrente. Os critérios abaixo continuam valendo para G-01.

**Revisão do G-01** · O [segundo ensaio](evidence/g01-session-test.md) separou as concessões por contexto de Login. Política aprovada para TEST com expiração em 15 min de inatividade ou 8 h absolutas, rotação obrigatória sob demanda e revogação individual e global. O [terceiro ensaio](evidence/g01-hardening-test.md) isolou a concorrência e as falhas entre dois processos Next. Distribuição corrigida do IdP, prova integrada e aceite do risco seguem pendentes.

## Topologia proposta para DEV

- Manter Next.js como única aplicação web e as três aplicações Java originais. Preservar as tarefas de inicialização e `yarn dev`. O acesso administrativo requer uma origem HTTPS de DEV previamente validada e callback exato. A confiança de CA deve ser específica dos processos.
- Reutilizar o Keycloak e os bancos separados de identidade e sessões previstos para DEV apenas após aprovação da topologia e verificação do isolamento. Separar os volumes e as credenciais de migração e runtime. Não misturar dados com Knowledge ou Vector. TEST continua descartável. Não iniciar a pilha bloqueada.
- O navegador acessa o BFF e o IdP. O BFF troca tokens somente para o recurso autorizado. O MCP exige HTTPS e autorização por consumidor e método. A identidade interna do AI permanece independente. Não importar o cliente de controle, a role auxiliar de audiência, usuários, certificados ou chaves de TEST.
- Antes de ativar, revisar imagem e dependências, aprovar os limites de revogação, homologar isolamento, rotação e recuperação, e comprovar compatibilidade dos consumidores. Em uma futura troca, iniciar com a descoberta desabilitada. O retorno deve fechar o opt-in, invalidar sessões e concessões afetadas e preservar os volumes.

### Ordem de inicialização proposta após aprovação

1. Em DEV na `dev`, iniciar uma única pilha de identidade. PostgreSQL do Keycloak e PostgreSQL de sessões ficam em segmentos próprios sem publicação dos bancos à LAN. Prever um caminho TLS privado e exclusivo do Next local para o segundo banco. Homologar o acesso pelo host, os consumidores autorizados e as negativas entre segmentos antes de escolher a forma de acesso. Preservar `ISOLATION_REVIEW_REQUIRED`. Usar credenciais específicas por serviço, material privado versionado fora do Git e regras de retorno verificadas.
2. Com saúde, certificados, emissor e descoberta OIDC verificados, executar a tarefa **Portfolio: Iniciar Backends**. O MCP só deve aceitar o ator e método próprios de cada cliente. Não dar ao navegador acesso ao MCP nem ao plano de gestão.
3. Executar `yarn dev` com a confiança da CA carregada antes do Node e a origem HTTPS aprovada. Conferir as oito áreas públicas com o opt-in administrativo desligado. Ativá-lo exigirá autorização separada. TEST nasce sob demanda sem portas no host e é descartado após a prova. PROD na `main` continua sem ativação.

## Limites da confiança

No desenho proposto, Studio e Console compartilham uma sessão opaca do BFF. Cada operação exige autorização no BFF e no serviço de destino. O navegador redireciona o usuário ao Keycloak e retorna ao BFF com um código de uso único. Toda comunicação com APIs administrativas, banco de sessão, endpoint de token e serviços Java fica no servidor. A interface do IdP é a única que coleta credenciais reais.

O [cliente de I-02](../../src/server/http/client.ts) continua recusando toda chamada. Sua lista de operações não inclui administração. Em implementação futura, a resolução de identidade ficará em módulos `server-only`, separados do transporte de negócio. Não aceitar URL, método, headers, escopos, audiência, autor ou ferramenta arbitrários do navegador.

## Realm e clientes propostos

Um realm por ambiente, sem federação entre eles. Usar `portfolio-dev` e `portfolio-test` nas respectivas instâncias. Reservar `portfolio-prod` para desenho próprio. Nunca usar `master` como realm do produto. Manter provisionamento administrativo separado, registro público e vinculação automática por e-mail desligados. Usar somente pessoas sintéticas pré-autorizadas no laboratório.

| Client ID por realm | Finalidade | Configuração a provar |
|---|---|---|
| `portfolio-bff` | Cliente OIDC confidencial único do Studio e Console | Standard Flow, PKCE obrigatório S256, `client_secret_basic` no endpoint de token, redirect exato por ambiente. Desligar implicit, direct grants, service accounts e fluxos não usados |
| `knowledge-api` | Recurso protegido e audiência do Knowledge | Sem Login, callbacks, concessões interativas ou conta técnica administrativa. Roles próprias do cliente |
| `mcp-api` | Recurso protegido e audiência do Console MCP | Mesmo isolamento. Separar descoberta e execução por ferramenta |

Desabilitar `Full Scope Allowed`, revisar os client scopes padrão e remover mapeadores que acrescentem audiências, grupos ou PII desnecessários. Sem curingas em redirects e origens. O navegador não precisa acessar o token endpoint por CORS. A integração de serviço do agente e o salto MCP → Knowledge exigem identidades de leitura separadas e autorização própria. Não conceder acesso administrativo ao Portfolio AI ou reutilizar `Session-Id` como identidade. Não propagar um bearer de `mcp-api` ao Knowledge.

## Login e identificação do ator

1. A aplicação inicia Login por POST de mesma origem, protegido contra CSRF. O BFF escolhe o provedor, o callback fixo e um destino de retorno enumerado entre Studio e Console. Não aceitar `callbackURL` ou escopos livres. Registrar a transação no servidor por até 5 minutos, com vínculo ao navegador.
2. A biblioteca gera `state`, `nonce` e PKCE S256. O verificador permanece no servidor. Solicitar `openid profile email` inicialmente para o mapeamento de conta da candidata, com minimização de claims. Sem `offline_access`. Usar conta pré-vinculada por emissor e subject. E-mail verificado pode ser requisito de perfil, nunca chave de autorização. Bloquear colisões e cadastro implícito.
3. No callback GET, consumir a transação uma única vez, verificar `state`, emissor, URI e vínculo PKCE. A biblioteca troca o código no servidor. Exigir ID token assinado e verificar algoritmo permitido, JWKS, `iss` exato, `aud=portfolio-bff`, `azp` quando aplicável, `sub`, tempos e `nonce`. Verificar correspondência de `sub` se usar UserInfo. Rejeitar ausência de ID token, descoberta divergente, endpoints externos ao emissor autorizado e qualquer modo degradado sem verificação.
4. Após sucesso, substituir o identificador de sessão, associar `(iss, sub)` ao usuário e vincular a sessão ao `sid` do IdP quando disponível. Impedir que outra conta ou outro realm reutilize o vínculo. Remover código e parâmetros da navegação por redirecionamento imediato para a rota permitida. Sem analytics, cache, logs da query ou envio de referer do callback.
5. Expor apenas estado, nome mínimo autorizado e capacidades de apresentação. O servidor relê a sessão para cada operação. Nenhuma decisão depende de props, layout, Proxy, prévia ou dados de armazenamento do browser.

Referências normativas para [validação OIDC](https://openid.net/specs/openid-connect-core-1_0.html) e [segurança OAuth](https://www.rfc-editor.org/rfc/rfc9700.html). Esses passos são requisitos de aceitação da biblioteca. Se não forem atendidos, interromper a avaliação e revisar a escolha, sem implementar o protocolo manualmente.

## RBAC por operação

**Proposta.** Usar client roles atribuídas por grupos de laboratório ou diretamente. Não atribuir privilégios pela simples presença de uma conta. No access token inicial de `portfolio-bff`, propor uma claim `portfolio_capabilities` com uma lista mínima de códigos derivados das roles efetivas da matriz. Validar assinatura, issuer, audiência, expiração e vínculo com o subject da sessão antes de usar essa lista. Negar valor ausente, malformado ou desconhecido. A renovação deve recalcular as permissões. Homologar o mapeador e sua consistência com as roles do token delegado.

| Operação futura | Audiência | Client scope | Role no recurso | Capacidade BFF |
|---|---|---|---|---|
| Consulta administrativa de projetos | `knowledge-api` | `ks-admin` | `project-reader` | `knowledge.project.read` |
| Criar projeto | `knowledge-api` | `ks-admin` | `project-creator` | `knowledge.project.create` |
| Alterar projeto | `knowledge-api` | `ks-admin` | `project-editor` | `knowledge.project.update` |
| Excluir projeto | `knowledge-api` | `ks-admin` | `project-deleter` | `knowledge.project.delete` |
| `server/discover` e `tools/list` | `mcp-api` | `mcp-console` | `tool-discoverer` | `mcp.discover` |
| `tools/call` de `listProjects` | `mcp-api` | `mcp-console` | `project-tool-reader` | `mcp.listProjects.execute` |

A matriz define o primeiro recorte de teste. Nenhuma linha está ativa. Exigir sessão + capacidade + operação permitida no BFF e audiência + scope + role + autorização do objeto no Java. Exigir também permissão de descoberta para iniciar uma execução no Console. O scope seleciona o recurso e não concede a role. Escrita não implica leitura. Não mapear a role Basic `admin` para todas as capacidades. Demais recursos, Tools e ações sem contrato permanecem negados. O Java preserva invariantes de versão, vínculo, importados e visibilidade. Não derivar capacidades do texto traduzido.

## Delegação entre BFF e Quarkus

**Aprovado para avaliação** · Validação via Quarkus OIDC e autorização por operação, com ator individual. **Proposta a homologar** · Token Exchange padrão V2 do Keycloak, no mesmo realm, em vez de enviar um token amplo aos dois recursos. O suporte de uma biblioteca mantida ao exchange é uma dependência em aberto.

1. Emitir access token inicial para `portfolio-bff` com audiência própria, sem audiência Java. Não usar ID token ou refresh token como bearer de API. Pré-configurar `ks-admin` e `mcp-console` como client scopes opcionais, com mapeamento de audiência e roles apenas do recurso correspondente, restritos às atribuições existentes. O browser não pode solicitar scopes adicionais. Habilitar Standard Token Exchange somente no cliente confidencial solicitante durante o ensaio.
2. Após autorizar a operação, o BFF autentica o cliente no endpoint de token do issuer fixado. Usar o grant `urn:ietf:params:oauth:grant-type:token-exchange`, `subject_token` de acesso do usuário e `subject_token_type` e `requested_token_type` iguais a `urn:ietf:params:oauth:token-type:access_token`. Derivar `scope` e `audience` exclusivamente da linha da matriz. Não solicitar refresh delegado, troca legada, impersonação ou credencial de máquina como ator.
3. O parâmetro `audience` filtra audiências disponíveis. A adição do scope opcional **amplia o conjunto inicial** e exige controle explícito no IdP. Provar que apenas o cliente e as atribuições autorizadas conseguem obter esse recorte. Uma política de redução estrita de scopes é incompatível com esse desenho inicial. Se não for possível restringir a ampliação, bloquear a delegação e reavaliar emissão por recurso. Não aceitar fallback para bearer multiuso. Ver [Keycloak Token Exchange](https://www.keycloak.org/securing-apps/token-exchange) e [RFC 8693](https://www.rfc-editor.org/rfc/rfc8693.html).
4. O BFF confere o resultado com biblioteca validada. Envia apenas o access token delegado via `Authorization: Bearer` pelo canal protegido ao destino fixado, com correlação própria e headers de protocolo permitidos. Sem redirect, proxy livre, cookie de sessão ou cópia de headers recebidos. Descartar o token delegado após o uso. A obtenção do token consome o prazo da operação. Não reiniciar o prazo nem repetir operações incertas.
5. Cada Java valida independentemente assinatura com chave do issuer, algoritmo permitido, tipo de token de acesso, tempo, issuer, audiência exclusiva do próprio recurso, `azp=portfolio-bff`, subject, scope e roles. Rejeitar audiência adicional mesmo que uma coincida. Confirmar formato do token e de `azp` na versão real. Não pressupor claim `act` nem aceitar um ator declarado pelo navegador.

| Campo | Regra de confiança proposta |
|---|---|
| `iss` e `sub` | Mesmos do usuário autenticado, estáveis entre tokens e distintos entre usuários. Usar subject público no realm do laboratório e verificar igualdade no exchange |
| `aud` e `azp` | Um único recurso de destino, cliente iniciador conhecido. Não misturar audiência do ID token e do access token |
| `scope` e `resource_access.<client>.roles` | Somente o escopo e as roles autorizados para a operação. Ignorar roles homônimas de outros clientes e de realm |
| `exp`, `iat`, `nbf` quando presente | Validar vigência e relógios. Rejeitar token vencido, prematuro ou de duração além da política |
| `sid` | Vincular ao Login quando fornecido. Não substituir `sub` por `sid`. Homologar correlação no Logout do IdP |

Auditar no Java o par `(iss, sub)`, cliente, operação, resultado e correlação segura. O Knowledge grava hoje apenas o nome do principal. Confirmar no serviço como preservar o emissor e o ator sem depender de e-mail ou apelido. A correlação do Knowledge é própria. Nunca fabricar auditoria no BFF.

Sem sessão válida, retornar 401. Com sessão válida e permissão insuficiente, 403 sem Logout global. Um 401 Java com sessão local válida exige classificar falha de delegação e revalidar identidade, sem replay automático. Falhas de IdP, banco ou validação indisponível bloqueiam acesso com erro seguro de indisponibilidade. Não refletir desafios, payloads, claims ou causas internas. Usar o contrato de I-02 e o fallback localizado enquanto faltarem códigos específicos.

## Sessões, renovação e revogação

**Valores iniciais para teste, sujeitos a aprovação.** A sessão do BFF sempre respeita o menor prazo aplicável. Revalidar no banco compartilhado e nunca depender apenas da expiração do cookie.

| Item | Política proposta |
|---|---|
| Transação OIDC | 5 min, consumo único e limpeza após erro. Código de autorização com vida de até 60 s |
| Sessão BFF | 15 min de inatividade, máximo absoluto de 8 h desde o Login. Atualizar atividade por ação autenticada em intervalos de até 1 min. Polling, prefetch e abas em segundo plano não prolongam sessão |
| Keycloak | SSO Idle 30 min, SSO Max 8 h. Client Session Idle 15 min, Max 8 h. Testar tolerâncias do IdP. Após expiração local, exigir nova autenticação interativa para restabelecer acesso |
| Access token | Inicial até 5 min, delegado até 60 s e limitado à vigência restante da sessão. Se o IdP não diferenciar a duração, avaliar 60 s para ambos e medir custo. Tolerância de relógio proposta de até 15 s |
| Renovação | Somente sob demanda antes de enviar a operação, quando restarem menos de 30 s. Rotação do refresh a cada uso e reutilização máxima zero. Sem renovação após inatividade, revogação ou teto absoluto |
| Alteração de privilégios | Retirar imediatamente acesso local ao receber invalidação. Para elevação, exigir nova autenticação, recalcular capacidades e trocar o identificador. Definir latência aceitável para mudanças originadas no IdP antes do aceite |

- **Persistência.** Usar PostgreSQL exclusivo com usuários, contas, sessões e verificações gerados pela versão candidata. Guardar criação, último uso, expiração absoluta, revogação e versão da sessão no servidor. Usar cookie opaco assinado, host-only, `Path=/`, `HttpOnly`, `Secure`, `SameSite=Lax` para callback GET e prefixo `__Host-` em HTTPS. Sem `Domain`, cache de sessão no cookie, armazenamento no browser ou compartilhamento entre perfis.
- **Tokens.** Manter acesso e refresh cifrados no servidor, com chave fora do banco, versionada e rotacionável. Minimizar retenção de ID token, identidade, IP e agente de usuário. Exigir descarte ou proteção comprovada do ID token, do estado temporário e do identificador persistido. Verificar permissões, backups cifrados, expurgo e ausência de material reutilizável em logs. Não aprovar persistência em claro por conveniência do adapter.
- **Concorrência.** Permitir um contexto por Login com sessão e concessão próprias. Abas que compartilham o cookie compartilham a sessão. Serializar a renovação por concessão entre instâncias e condicionar a gravação à sessão ainda ativa. Uma renovação vence, as demais releem. Logout impede gravação tardia. Em `invalid_grant`, reutilização ou resultado incerto da rotação, invalidar a concessão afetada e pedir novo Login. Não reapresentar o refresh antigo. Validar separadamente dois logins que reutilizam o mesmo SSO, pois o Keycloak pode vincular ambas as concessões ao mesmo contexto remoto.
- **Logout local.** POST com origem exata, Fetch Metadata e proteção CSRF da solução aprovada. Revogar no banco e confirmar em outra instância, apagar cookie, limpar conteúdo e caches das duas superfícies, invalidar requisições em voo e notificar as demais abas sem dados sensíveis. Falha no banco exige bloquear acesso e reconciliar a revogação. Não afirmar sucesso pela simples remoção do cookie.
- **Logout no IdP.** Invalidar a concessão no servidor e comprovar encerramento SSO separadamente. Avaliar [RP-Initiated Logout](https://openid.net/specs/openid-connect-rpinitiated-1_0.html) com `client_id`, retorno exato e `state` de uso único, sem tokens na URL. Provar comportamento de confirmação do Keycloak. Se indisponível, preservar revogação local, sinalizar resultado remoto desconhecido e impedir reentrada silenciosa. Para saídas iniciadas no IdP, avaliar [Back-Channel Logout](https://openid.net/specs/openid-connect-backchannel-1_0.html) com suporte mantido, validação de assinatura, emissor, audiência, evento, tempo, `jti` de uso único e vínculo `sid` ou `sub`. Não criar receptor artesanal.
- **Limite de revogação.** O [Keycloak não revoga em cascata os access tokens trocados](https://www.keycloak.org/securing-apps/token-exchange). O BFF deve bloquear imediatamente novas operações após revogação local. Medir no Java a janela residual do token emitido, inclusive tolerância. Se a política exigir retirada imediata, comprovar consulta online ou invalidação distribuída antes de habilitar operações. Não prometer cancelamento do trabalho remoto.

## Adaptação prevista para I-06

No [Studio](../../src/components/knowledge-studio/KnowledgeStudio.tsx), `changeSession` controla a prévia local. [SessionControls](../../src/components/access/SessionControls.tsx) contém os botões e a animação. [AuthenticationPreview](../../src/components/access/AuthenticationPreview.tsx) usa o [AccessDialog](../../src/components/access/AccessDialog.tsx). O [modelo atual](../../src/lib/access-presentation.ts) e suas fixtures continuam isolados.

- No modo integrado futuro, reutilizar controles, hierarquia do diálogo, tokens, foco inicial, Escape, contenção e devolução do foco. Substituir o formulário demonstrativo por explicação e ação de continuar no IdP. Cancelar antes da navegação mantém o visitante. Não enviar valores do formulário de prévia. Impedir duplo envio.
- Após retorno, revalidar sessão no servidor, restaurar apenas a rota autorizada e mover foco para o controle ou aviso. Compartilhar projeção mínima entre Studio e Console. Revogação e Logout limpam seleção, trilha, histórico restrito e respostas tardias também ao voltar pelo histórico. Um 403 preserva a parte ainda autorizada.
- Preservar timelines, redução de movimento e temas. Nenhuma decisão de acesso espera o fim da animação. Usar `Suspense` para leitura dinâmica com Cache Components, sem sessão no shell ou em cache compartilhado. A tela hospedada pelo Keycloak é externa ao Design System. Eventual tema do IdP precisa de revisão própria.
- Reutilizar termos de [acesso](../../src/utils/access.pt-BR.json) compatíveis com estados reais. Reservar textos de prévia à demo. Mensagens novas ficam em JSON pt-BR, com códigos estáveis e [fallback de integração](../../src/utils/integration.pt-BR.json). Não exibir `error_description` do provedor. Nenhuma alteração de interface ou catálogo acompanha I-03.1.

## Plano incremental e aceite

| Etapa | Entrega e responsável | Evidência para avançar |
|---|---|---|
| I-03.1 · Esta preparação | Arquitetura e frontend documentam contrato, versões, ameaças, limites e testes | Links, referências, coerência com I-02 e ausência de mudanças executáveis verificados. Avaliação técnica continua aberta |
| I-03.2 · Laboratório isolado | [Infraestrutura](../../infra/identity/README.md), imagens, TLS, segredos, realm, mapeadores e Compose | Exigir isolamento efetivo nos dois sentidos, readiness, persistência, discovery, emissores e callbacks. Conferir [evidências e bloqueios](evidence/i03-2.md) antes de autorizar I-03.3 |
| I-03.3 · Avaliação da candidata | Frontend verifica Better Auth e driver em aplicação de teste separada | Provar fluxo OIDC, sessão PostgreSQL, minimização, rotação e Logout conforme a matriz abaixo. Registrar decisão de adotar ou rejeitar antes de integrar ao produto |
| I-03.4 · Delegação | IdP, segurança e equipes Java avaliam troca e validação nos dois BOMs | Contratos conferidos com tokens reais de TEST, audiências exclusivas, rejeições e ator individual. Alterações Java dependem de tarefas próprias |
| I-03.5 · Homologação | Segurança, frontend e Java revisam evidências | Aprovar matriz final, limites de revogação, dependências e riscos residuais. Publicar relatório sem tokens e atualizar G-01. A sessão da UI continua em I-06 |

### Matriz mínima de testes futuros

| Camada | Cenários e resultado exigido |
|---|---|
| Offline | Perfil ausente ou cruzado, origem e retorno desconhecidos, capacidade ausente, código futuro, JSON incompleto. Negar por padrão e exibir texto seguro. Nenhum teste offline comprova emissão ou validação de token |
| OIDC real em TEST | Login permitido, recusa ou cancelamento, conta sem vínculo, e-mail coincidente, assinatura, issuer, audiência, nonce, state, PKCE ou callback inválidos, transação expirada ou repetida e chaves rotacionadas. Somente o fluxo íntegro cria sessão nova |
| Fronteira BFF | CSRF de Login/Logout, origem alheia, sessão fixada, preview, headers de identidade, endpoint de tokens e retorno externo recusados. Inspecionar cookies, URL, HTML, RSC, JS, logs e respostas sem guardar dados brutos |
| PostgreSQL e tempo | Duas instâncias, abas concorrentes, reinício, inatividade, teto absoluto, segundo Login, refresh simultâneo, falha de banco e Logout durante renovação. Nenhuma sessão antiga pode voltar. Comprovar retenção e proteção no banco |
| Knowledge e MCP | Matriz por linha com ator autorizado e outro sem role. Exigir 401 sem credencial válida, 403 sem capacidade, negar objeto alheio, role homônima, ID token, audiência dupla ou invertida, scope ausente, Tool fora da lista e troca ampliada indevida. Distinguir falha HTTP, JSON-RPC e erro da Tool |
| Auditoria e revogação | Dois sujeitos distintos, mesma pessoa nos dois serviços, correlação BFF e Java separadas. Verificar saída local, iniciada no IdP, indisponibilidade remota, remoção de role, token já emitido e tempo máximo residual. Escrita sintética apenas em tarefa autorizada com dados descartáveis |
| Regressão futura em I-06 | Studio e Console, visitante e administrador, teclado, leitor de tela, temas, foco, mobile e movimento reduzido. Testar histórico, duas abas, 401, 403 e resposta atrasada após Logout |

**Critério de encerramento.** I-03 exige evidência do IdP, do BFF e dos dois serviços em TEST, com contrato e riscos aceitos. Registrar versões, SHA, perfil, cenário, resultado, skips e limitações. Não encerrar por documentação, build ou mocks. Em falha, manter o cliente real desabilitado, suspender o ensaio, invalidar sessões e concessões do laboratório e conservar somente evidências sanitizadas. Não promover automaticamente a I-06, PROD ou operações de negócio.
