# I-01 — decisões arquiteturais e alternativas

**Decisão atual** · A partir de `2ba1aeb`, D-06 consolida as escolhas para avaliação local e orienta [I-03.1](../identity-i03.md). As alternativas anteriores ficam como histórico. Nenhuma tecnologia de identidade foi provisionada ou integrada. [Roadmap](../roadmap.md) e [fundação I-02](../foundation-i02.md).

## Aprovado pelo escopo atual

| Decisão | Efeito |
|---|---|
| D-01 — RAGAS intencionalmente fora do escopo | G-09 encerrado por decisão de produto. Não procurar outra branch, instalar RAGAS ou tratá-lo como condição de integração. Preservar integralmente RAG, PGVector, embeddings, memória, MCP e guardrails. A decisão não certifica qualidade semântica |
| D-02 — confiança e responsabilidades | Next.js BFF de mesma origem. Domínio, persistência de negócio, auditoria, memória e RAG nos serviços Java independentes. Persistência de sessão do BFF separada conforme D-06 |
| D-03 — público e administração | Público apenas sobre registros/atributos explicitamente autorizados; administração autenticada e identidade compartilhada entre Studio e Console. A implementação do recorte no domínio e da identidade ainda são gates |
| D-04 — ambientes e branches | `dev` para DEV, ambiente de desenvolvimento e homologação funcional. `main` para PROD, ambiente de produção. TEST é um contexto temporário de testes automatizados com mocks, fixtures e recursos descartáveis quando necessários. Não manter uma terceira branch ou um terceiro ambiente permanente de aplicação |
| D-05 — fundação independente | Preservar configuração, HTTP, erros e testes offline de I-02. Não ativar clientes de negócio ou prévias como autenticação |
| D-06 — identidade para avaliação local | Keycloak, OIDC Authorization Code com PKCE, Better Auth como candidata no Next, sessões em PostgreSQL independente, Quarkus OIDC nos serviços, RBAC por operação, Docker Compose local e comunicação administrativa exclusivamente pelo servidor |

**Alcance de D-06.** As tecnologias e o fluxo estão aprovados para avaliação. A escolha definitiva da biblioteca, o mecanismo de delegação, os nomes de realm e clientes, as permissões e os prazos propostos em [I-03.1](../identity-i03.md) exigem validação. O [laboratório](../identity-lab-i03.md) detalha versões e configuração propostas. Não há autorização de instalação, alteração Java ou implantação em PROD.

## P-01 — provedor OIDC

| Alternativa | Adequação | Custo técnico / limitação |
|---|---|---|
| Keycloak local, realm de laboratório separado | Candidato preferencial para discutir: domínio de configuração reproduzível em DEV/TEST e integração OIDC documentada; permite evoluir a delegação por audiência | Exige operação, banco/configuração/versionamento e segurança do IdP. Não está instalado. Imports de realm/usuários não devem carregar credenciais reais |
| Auth0 com tenant de desenvolvimento e tenant de teste separados | Login hospedado reduz responsabilidade de implementação do fluxo no produto | Depende de conta, conectividade, política externa e avaliação de plano/residência de dados. Não é um ambiente totalmente local/offline |

**Decisão local** · Avaliar Keycloak com OIDC Code + PKCE. Auth0 fica como alternativa histórica. Validar versão, realm, clients, audiências, redirects, provisionamento e Logout. Não coletar senha no modal nem usar ROPC ou Basic como substituto.

Fontes: [Keycloak OIDC](https://www.keycloak.org/securing-apps/oidc-layers), [Auth0 Universal Login](https://auth0.com/docs/authenticate/login/auth0-universal-login). Não foram comparados preços nem provisionados tenants.

## P-02 — biblioteca de autenticação no Next.js

| Alternativa | Evidência / benefício | Verificação obrigatória antes da escolha |
|---|---|---|
| Better Auth com Generic OAuth/OIDC e sessão opaca no servidor | A documentação oferece OIDC genérico, PKCE e gestão de sessão/store. Candidato para projeto sem autenticação legada | Spike com Next 16.5.1, React 19.3.1, Cache Components, IdP escolhido, callbacks, proteção CSRF, logout e refresh. Revisar cookie cache para não manter autorização revogada |
| Auth.js / NextAuth com provider OIDC e adapter de banco | Providers e integração Next documentados; opção caso haja familiaridade ou requisito específico | A documentação consultada cobre v5 beta e posteriores e oferece migração para Better Auth. Fixar release/status de manutenção e adapter compatível; não inferir versão estável ou compatibilidade só pelo nome |

**Candidata aprovada para avaliação** · Better Auth. Auth.js fica como alternativa histórica. Exigir verificação OIDC, persistência segura, revogação e compatibilidade comprovadas antes da adoção. A biblioteca não decide regras de catálogo nem resolve sozinha a delegação Java.

Fontes: [Better Auth Generic OAuth](https://better-auth.com/docs/plugins/generic-oauth), [sessões](https://better-auth.com/docs/concepts/session-management), [Auth.js](https://authjs.dev/getting-started). Compatibilidade ponta a ponta ainda não foi executada.

## P-03 — armazenamento e ciclo de vida de sessão

| Alternativa | Vantagem | Risco / condição |
|---|---|---|
| Sessão opaca em PostgreSQL próprio do BFF/IdP adapter | Revogação explícita, transações e compartilhamento entre instâncias; persistência verificável | Exige driver/adapter, migrations próprias e política de retenção. Nunca acessar tabelas do catálogo/PGVector como store de sessão; banco lógico e privilégios separados |
| Sessão opaca em Redis | TTL e revogação compartilhada adequados a sessões de curta duração | Infraestrutura/cliente adicionais e decisões de persistência, disponibilidade e invalidação. Não foi instalado |
| Cookie assinado/criptografado sem store | Menos infraestrutura | Não atende sozinho à revogação imediata e à retenção exclusiva de tokens no servidor. Não é recomendação para o requisito atual |
| Memória de processo | Simplicidade em um teste isolado | Perde sessão ao reiniciar, não compartilha instâncias e não serve como fallback silencioso para DEV integrado/PROD. Não implementada |

**Decisão local** · Persistir sessões opacas em PostgreSQL próprio, independente do IdP, catálogo e PGVector. Redis fica fora do laboratório inicial. Os prazos, rotação, limpeza, concorrência, recuperação e Logout entre abas e instâncias continuam em avaliação.

## P-04 — delegação para Quarkus e auditoria

| Alternativa | Uso possível | Gate |
|---|---|---|
| Bearer do usuário emitido para a audiência correta do serviço | Quarkus valida issuer, assinatura/JWKS, audience, expiração e roles; ator individual permanece identificável | Requer configuração/extensão OIDC nos serviços, mapeamento de capacidades e transporte protegido. As revisões atuais não aceitam esse mecanismo automaticamente |
| Token exchange para credencial de usuário com audiência/escopo reduzidos por serviço | Evita encaminhar token amplo e permite separar Knowledge, MCP e leitura do agente | Depende do IdP e contratos aprovados. Exigir preservação de subject/actor e auditoria; não usar impersonation ou header de ator como atalho |
| Conta técnica administrativa compartilhada | Pode acessar Basic local | Rejeitada como desenho de administração individual: perde autoria real. Não confundir autenticação do serviço com autorização do usuário |

**Decisão local** · Avaliar Quarkus OIDC, RBAC e autorização por operação no BFF e no serviço. O [contrato I-03](../identity-i03.md) propõe Token Exchange V2 para emitir bearer por audiência com ator individual. A troca ainda não está aprovada. O agente público mantém identidade e permissões independentes.

Fontes: [Quarkus Bearer OIDC](https://quarkus.io/guides/security-oidc-bearer-token-authentication/), [Keycloak token exchange](https://www.keycloak.org/securing-apps/token-exchange). Confirmar suporte nas versões fixadas 4.0.1 e 3.40.1.1 em tarefa Java própria; não atualizar serviços nesta etapa.

## P-05 — visibilidade no domínio

| Alternativa | Benefício | Dependência |
|---|---|---|
| Dimensão de publicação do registro independente de visibilidade de código, com DTO público por allowlist | Expressa o requisito do produto sem reinterpretar Project.visibility. Permite aplicar autorização a campos, relações, evidências, agregações e consultas por ID | Modelagem/contratos no Knowledge, propagação a MCP/RAG e testes negativos; default de conteúdo não classificado deve ser fechado |
| Projeção pública curada/versionada, independente da visão administrativa | Torna o recorte publicável verificável e reproduzível, inclusive para corpus RAG | Workflow de publicação/retirada, revisão e geração autorizada ainda inexistentes; risco de snapshot antigo durante revogação |

**Recomendação pendente de modelagem:** dimensão explícita no domínio + projeção pública mínima. Princípio já aprovado: registro/atributo sem autorização explícita não é público. Proibir relações/contagens que revelem privados e considerar revogação de memória/caches/geração RAG. O BFF não filtrará a Catalog API interna como substituto dessa política. G-02/G-08 continuam abertos.

## P-06 — ambientes e limites operacionais

| Perfil | Decisão local em I-02 | Condição ainda pendente |
|---|---|---|
| DEV | Loopback com portas distintas e padrão local de 8084, 8083 e 8081. Integração desabilitada | Confirmar isolamento e perfis de build antes de usar serviços locais |
| TEST · contexto automatizado | Mocks e fixtures por padrão. Destinos explícitos e isolados quando necessários, fora das portas DEV. | Infraestrutura criada para o teste e removida ao terminar. A porta 9084 do Knowledge é referência histórica do contexto de teste |
| PROD | Perfil recusado. Um build otimizado da UI não habilita a integração | Comparar serviço Node em rede privada e hospedagem gerenciada com conectividade privada. Decidir DNS, TLS, restrições de saída, gestão de segredos, store compartilhado, escalabilidade e duração máxima. G-03 exige build e segurança próprios no Java |

As portas são definidas pelo servidor em configuração confiável. Portas diferentes sozinhas não comprovam isolamento de dados. Não promover perfis DEV, Basic local ou demos a PROD.

- I-02 suporta somente `BFF_ENV=dev|test`, independente de `NODE_ENV`. PROD e DNS de containers/remotos continuam bloqueados.
- Destinos Java de I-02 usam loopback literal HTTP(S), porta definida no servidor, sem credenciais, query, fragmentos ou paths arbitrários. O desenho TLS e DNS do IdP em I-03 exige validação específica, sem relaxar a allowlist Java nem aceitar URL do navegador.
- Os padrões de teste são 5 s para catálogo, 10 s para administração e descoberta, 35 s para execução e 120 s para chat. O teto configurável é de 300 s por prazo. Entrada de 16 KiB e resposta de 1 MiB admitem até 64 KiB e 8 MiB respectivamente. Administração e descoberta são reservas de configuração. Nenhum desses valores altera Java ou habilita integração.
- Para limites de taxa e concorrência, comparar controle no gateway e controle compartilhado por ator, conversa e operação. A decisão precisa cobrir múltiplas instâncias, custo por geração, páginas de Tools e tratamento de excesso. Faltam medições de carga, latência e tamanho por operação. Nenhum limitador distribuído ou SLO foi aprovado.
- Alternativa A para chat: requisição síncrona com deadline total do Java menor que BFF/edge/browser, medido sob Tools/reprompt e cancelamento. Alternativa B: job assíncrono com consulta de status, que exigiria contrato de backend inexistente. Escolha depende de hosting, capacidade e UX; não implementar polling fictício.
- Timeout atual de 360s por chamada do modelo não cabe automaticamente no orçamento interativo proposto. Aprovação e homologação fim a fim continuam G-10; não declarar resolvido porque um AbortController funciona offline.

## Avaliação de D-06 em 19/12/2026

O [ensaio de descoberta em TEST](../evidence/i03-i09-discovery-test.md) sustenta manter Better Auth como candidata e Token Exchange padrão como alternativa verificada para `mcp-api`. A autorização por capacidade cabe ao BFF e a de operação também ao Java. O ensaio não decide a adoção de bibliotecas, a topologia de DEV nem a autorização de outras audiências. Sessões concorrentes e retenção de concessões após Logout exigem revisão antes da adoção. O bloqueio `ISOLATION_REVIEW_REQUIRED` continua vigente.

## Revisão de D-06 após o ensaio de sessões

**Política aprovada para homologação em TEST.** Sessões simultâneas independentes, com sessão local e concessão OAuth próprias por contexto de Login. Abas com o mesmo cookie compartilham a sessão. Usar PostgreSQL independente, 15 minutos sem atividade explícita, 8 horas absolutas, renovação sob demanda, rotação obrigatória do refresh e revogação individual ou global. O [ensaio OIDC](../evidence/g01-session-test.md) usou um BFF. A [extensão distribuída](../evidence/g01-hardening-test.md) avaliou dois processos e falhas com um emissor simulado. Diante de emissão incerta, invalidar a sessão e exigir novo Login. Os 35 s de descoberta são alvo experimental sem aceite do risco.

Manter Better Auth como candidata para OIDC e sessões, com armazenamento por sessão, serialização e autorização explícitas. O comportamento padrão por conta é insuficiente. A extensão precisa de revisão e ensaios de falha antes de adoção. Não há indicação de substituir a biblioteca nesta etapa. A seleção final, a aceitação da janela de revogação e a topologia de DEV continuam pendentes.

## Gates pendentes e decisão necessária

P-01 a P-04 têm direção local aprovada por D-06. Faltam validação da candidata, delegação por ator e comprovação integrada da política de sessão. P-05 depende do contrato de domínio e revogação. D-04 define DEV, PROD e o contexto TEST. P-06 mantém abertas a topologia aprovada, a hospedagem e a homologação de segurança. G-03 permanece aberto.

I-01 permanece **parcial**. I-02 tem a fundação offline validada. O aceite integrado depende das aprovações de ambiente e contratos descritas no [roadmap](../roadmap.md).
