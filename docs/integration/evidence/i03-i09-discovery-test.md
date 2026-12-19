# I-03 e I-09 · Descoberta autorizada em TEST

**19/12/2026 · Resultado do recorte** — Um leitor autenticado inspecionou os 17 schemas reais no Console. Um observador autenticado recebeu 403. O MCP negou execução ao leitor. O teste complementa a [prova anterior com sessão sintética](i09-mcp-console-test.md). G-01 continua aberto. A rota do produto segue desabilitada por padrão, sem dependências de identidade adotadas.

## Escopo comprovado

Platform `dev@a0ed2dd` com as alterações locais do handler e do realm. Cópia do MCP `pos-ia@3ded6b0` com guarda, propriedades de TEST e extensão OIDC. Knowledge `101ade3` e AI `b2bb933` ficaram fora da rede. A autorização cobriu somente as cópias descartáveis. Os [modelos de revisão](../../../infra/identity/discovery-test/README.md) mantêm os digests, a configuração e as sondas sem material emitido.

- Duas redes de controle deram dois positivos locais e duas negativas cruzadas. No laboratório efetivo, seis participantes e sete bridges internas em modo `isolated`. Inspeção dos seis sem rota padrão, conexão às redes DEV, portas publicadas, Docker Socket ou volumes persistentes. O browser acessava apenas as redes do app e do IdP. PostgreSQL de identidade e PostgreSQL de sessões em tmpfs separados. O bloqueio do laboratório antigo continua ativo.
- Keycloak 26.8.3 com cliente confidencial `portfolio-bff`, callback HTTPS exato, dois usuários sintéticos pré-vinculados, fluxo Authorization Code com S256, state e nonce. A conta leitora recebe a capacidade composta pela role de descoberta. O observador não recebe a capacidade. Nenhum cliente de Knowledge ou role de execução nesse realm.
- Next 16.5.1 em Node 24.24.0. Better Auth 1.7.30 com generic OAuth/Keycloak e pg 8.23.0 em PostgreSQL 18.7. Migração restrita ao banco descartável com quatro tabelas. A conexão do app usou TLS, o papel de execução não tinha CREATE no schema. A sessão era lida do banco, sem cache no cookie. O cookie opaco `__Host-i09-session` foi observado host-only, Secure, HttpOnly, Path=/ e SameSite=Lax. Na versão avaliada o prefixo automático `__Secure-` foi suprimido para preservar `__Host-`, mantendo Secure explícito.
- A tentativa anterior de selecionar a conta por provedor falhou. A versão avaliada requer o identificador local da conta. A cópia resolve esse identificador pela sessão e pela lista pré-vinculada. Também foi corrigida a entrega da configuração verificada ao handler, que antes retornava 404. O navegador não escolhe conta, método ou destino.
- jose 6.3.1 valida o JWT inicial para o BFF. openid-client 6.9.1 solicita a troca padrão por token de audiência única `mcp-api`, escopo `mcp-console`, mesmo sujeito e validade de até 60 s. O BFF verifica a sessão antes da descoberta, novamente antes da lista e antes da entrega. Não envia o token inicial ao MCP no fluxo normal.
- Quarkus 3.40.1.1 com Java 25 e `quarkus-oidc` na cópia. JWKS e issuer HTTPS, RS256, expiração, audiência, `azp`, sujeito, tipo, role e escopo. Somente POST em `/mcp`. A guarda lê o corpo antes do despacho e confere método e versão `2026-07-28` com os headers. O teste positivo exigiu o marcador da guarda. A cópia nega as demais superfícies e não atende ao AI. Não transferir a política integral para o MCP original.
- Imagens fixadas por digest. Maven com checksums estritos e empacotamento bem-sucedido, sem suíte Java de negócio. npm ci sem scripts de instalação. As seis entradas do lock sem integridade própria eram empacotadas com a variante WASM ausente da cópia. Essa verificação não representa uma aprovação de SCA.

## Matriz de resultados

| Controle | Resultado observado | Meio |
|---|---|---|
| Login dos dois usuários | 200 na solicitação, callback 302 e cookie protegido | Playwright 1.58.2, Firefox interno com CA de TEST |
| Sem sessão ou com cookie adulterado | 401, sem catálogo | Playwright |
| Sessão expirada | Lista removida após 180 s. Cookie reapresentado com validade local prolongada recebeu 401 | Playwright |
| Logout local | 200 nos dois usuários, replay 401 mesmo com MCP indisponível | Playwright |
| Revogação no banco | Exclusão da sessão do observador mudou 403 para 401 sem apagar o cookie no navegador | PostgreSQL de TEST e Playwright |
| Observador | 403 sem dados. A tentativa separada de troca foi recusada pelo IdP com `invalid_request` de audiência ou escopo | BFF, UI e sonda no servidor |
| Leitor | 200, `server/discover` e `tools/list`. Comparação estrutural dos 17 schemas da tela com os retornados pelo BFF | Java real, BFF e Playwright |
| API de obtenção de token, Logout sem proteção, POST do catálogo, parâmetro de execução | 404, 403, 405 e 400 respectivamente | Playwright |
| MCP direto sem token, token inválido, audiência do BFF, token delegado após expiração | 401 nos quatro casos | HTTPS direto da cópia do app |
| Listagem direta autorizada | 200, 17 Tools e guarda confirmada | Quarkus |
| `tools/call`, método divergente, lote misto, `resources/list`, SSE legado e messages | 403 em todos, sem execução | Quarkus |
| JSON malformado recebido pelo Java | 400 | Quarkus |
| MCP desligado | 503, `UPSTREAM_UNAVAILABLE` sem lista, Logout preservado | Playwright e BFF |
| Resposta inválida do upstream, timeout e troca de identidade em voo | Respostas seguras sem catálogo | Fixtures BFF, sem injetar falha no Java |

## Limites e decisão

Better Auth mostrou compatibilidade para este recorte. **Manter como candidata.** A revogação local funciona por sessão. A auditoria observou duas sessões simultâneas do leitor e, ao final, zero sessões ativas, mas ainda dois pares de tokens OAuth nas contas. A opção de cifragem estava ativa, nenhum desses campos começou com o prefixo JWT pesquisado e nenhum ID token permaneceu salvo. Essa inspeção não prova proteção completa do armazenamento. O Logout não comprovou encerramento do SSO nem invalidação da concessão no provedor.

O IdP negou a troca do observador antes de emitir um token para o MCP. A guarda exige a role, mas não houve teste isolado com JWT válido de audiência correta sem role. A matriz não isolou emissor incorreto ou assinatura adulterada de JWT bem formado. O token inválido usado era malformado. A expiração foi confirmada após o vencimento, sem medir toda a janela residual depois do Logout. O [Keycloak documenta o limite de revogação da troca](https://www.keycloak.org/securing-apps/token-exchange).

Antes de considerar DEV, revisar em TEST a concorrência e rotação por concessão, separação ou unicidade de sessões por conta, revogação remota, auditoria, negativas JWT isoladas e ciclo de UI entre abas. Revalidar a segregação do consumidor AI e do Console sem alterar o contrato interno. Após aprovação explícita de bibliotecas e topologia, preparar configuração própria de DEV com TLS, credenciais exclusivas e ativação restrita. Manter a rota desabilitada até provar os controles. Execução de Tools, CRUD e integração do AI não fazem parte deste aceite.

## Qualidade e descarte

Quatro testes do laboratório, 133 testes BFF, TypeScript, ESLint nos caminhos de código e testes, isolamento server-only, build Next de 13 páginas e inspeção de 26 JS, 7 HTML e 34 RSC passaram. A sonda de TEST verificou 61 arquivos estáticos e a saída privada do Next. Não houve correspondências dos marcadores de segredo pesquisados nesses arquivos ou de JWT, Bearer, código de callback e chave privada pesquisados nos logs do IdP e MCP. Não foram arquivados perfis, credenciais, traces ou respostas brutas.

Removidos os seis containers, sete redes, três imagens exclusivas e cópias privadas do ensaio. Dois volumes anônimos vazios sem prova de propriedade não foram apagados. Os dois PostgreSQL DEV permaneceram saudáveis e as portas 3000, 8081, 8083 e 8084 estavam em escuta. As oito áreas do Studio têm regressão offline, sem nova homologação real neste ensaio. O manifesto de 392 documentos e 545 chunks permanece referência anterior, sem leitura ou alteração do índice.

Referências de implementação incluem o [plugin OAuth da versão avaliada](https://github.com/better-auth/better-auth/blob/v1.7.30/packages/better-auth/src/plugins/generic-oauth/index.ts), [sessões Better Auth](https://better-auth.com/docs/concepts/session-management), [grant genérico do openid-client](https://github.com/panva/openid-client/blob/v6.9.1/docs/functions/genericGrantRequest.md) e [configuração OIDC do Quarkus](https://quarkus.io/version/3.40/guides/security-oidc-configuration-properties-reference/).
