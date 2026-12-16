# I-02 — fundação BFF implementada

Escopo autorizado: infraestrutura de servidor DEV/TEST e testes offline, independente das [decisões ainda pendentes do I-01](decisions/i01-local-foundation.md). Não é um release integrado e não implementa autenticação.

## Arquivos e responsabilidades

| Arquivo / grupo | Responsabilidade |
|---|---|
| `src/server/config/environment.ts` | Configuração explícita, tipada e validada, estruturas congeladas e erro sem valores rejeitados |
| `src/server/http/upstreams.ts` | Registro fechado de operações/destinos, método/media type por operação, tamanho de entrada e headers construídos no servidor |
| `src/server/http/transport.ts` | Primitiva HTTP com fetch obrigatório/injetado, deadline total, cancelamento, limites de resposta, rejeição de redirects e cleanup |
| `src/server/http/client.ts` | Fronteira de uso real **bloqueada**, rejeita antes de alcançar fetch nativo |
| `src/server/http/context.ts` | UUID de correlação criado no servidor, sem identidade/headers de usuário |
| `src/server/http/errors.ts` e `src/contracts/bff/errors.ts` | Erros internos classificados e contrato público mínimo sem payload, URL, headers ou stack upstream |
| [Resolução de mensagens](../../src/lib/integration-messages.ts) e [catálogo pt-BR](../../src/utils/integration.pt-BR.json) | Apresentação independente do transporte, com cobertura dos códigos estáveis |
| `.env.example` | Variáveis aceitas, defaults locais e limitações; sem credenciais |
| `tests/bff/` | Runner nativo Node, casos adversos offline e fixture isolada de compilação Next para o marker |

Todos os módulos de `src/server/` importam `server-only`. O Next 16.5.1 fornece o marcador internamente. O contrato compartilhado contém os códigos, o verificador e os tipos públicos. A camada de apresentação importa somente esse contrato e o catálogo. As demos permanecem desconectadas.

## Configuração e ativação

`readServerConfig()` é lazy: nenhuma leitura de env, rede ou side effect de negócio ocorre no import. `BFF_ENV` é obrigatório para a função; ambientes aceitos DEV/TEST. `NODE_ENV=production` de um build local não seleciona um perfil Quarkus nem habilita PROD. O modo TEST exige todos os destinos, sem herança automática de DEV.

`BFF_INTEGRATION_ENABLED` aceita somente `false` ou ausência; `true` e outros valores geram ConfigurationError. A configuração sempre retorna `integrationEnabled:false`, e `requestUpstream` falha com INTEGRATION_DISABLED antes de fetch. Não há feature flag que contorne os gates. A primitiva de transporte é testada diretamente por injeção de respostas sintéticas; isso não é autenticação simulada ou ativação de negócio.

Variáveis: consulte [`.env.example`](../../.env.example). Não foi criado `.env.local`; o exemplo pode ser copiado manualmente quando houver necessidade de configuração local. TEST do Knowledge usa a porta documentada 9084; portas de MCP/AI de teste devem corresponder às instâncias isoladas escolhidas. Os números 9083/9081 usados em testes unitários são apenas endereços sintéticos, nunca instâncias iniciadas ou contratos afirmados.

Em DEV, os padrões locais são Knowledge na porta 8084, MCP em `/mcp` na porta 8083 e AI na porta 8081. Aceitam-se apenas `localhost`, `127.0.0.1` e `[::1]` por HTTP(S), com portas explícitas, distintas e fora do padrão do esquema. TEST exclui as três portas padrão de DEV. O servidor define as portas. A validação rejeita caminhos livres, credenciais, query, fragmento, IP abreviado, espaços, barras invertidas e hosts remotos. O transporte aceita somente a configuração congelada criada por `readServerConfig`, sem cópias modificadas ou desserializadas.

Registro inicial reconhece somente `knowledge.summary` (GET do contrato existente), `mcp.exchange` (POST ao endpoint existente, sem adapter de protocolo) e `assistant.message` (POST textual existente). Não há operação administrativa, snapshot, path livre, header livre, método livre ou destino arbitrário. Esse registro delimita a primitiva; não concede acesso público ou permissão para executá-la. Clientes reais, schemas de negócio e autorização serão I-05/I-06/I-09/I-10.

## Transporte e erros

- `redirect:manual`, `cache:no-store`, `credentials:omit`; nenhum forwarding de Cookie, Authorization, Session-Id, X-User, Set-Cookie ou desafios Basic.
- Corpo de entrada contado em bytes UTF-8, não caracteres. Limite de resposta vale no Content-Length e no stream efetivo, inclusive sem header ou após descompressão feita pelo fetch. Corpo excessivo/UTF-8 inválido/media type inesperado é descartado.
- Deadline começa antes do fetch e cobre headers e consumo completo do body. Abort externo e timeout cancelam o sinal e a leitura; a espera também termina se uma implementação injetada ignorar o sinal. Resposta tardia é descartada/cancelada. Não há retry automático.
- Timers, listener externo e reader são encerrados. Cada requisição possui controlador/contexto próprios; cancelamento não afeta outra requisição.
- Em erros HTTP, somente o status e o UUID upstream válido ficam disponíveis internamente. Erro HTTP, falha de rede, redirect, timeout, cancelamento e resposta inválida permanecem códigos diferentes. Mapeamento de Problem Details/DTO, razões de negócio e semântica MCP ainda são I-05/I-09.
- O erro público contém apenas `code`, `correlationId` e `outcome`. Não expõe stack, URL, conteúdo rejeitado ou causa bruta. Não há Route Handler ou mapeamento HTTP público criado neste incremento.
- Correlação BFF é UUID próprio. ID upstream é preservado apenas quando possui formato UUID válido, separado do BFF. Knowledge gera seu próprio X-Correlation-ID; isso ainda não é tracing distribuído ou prova de autoria.
- Texto/JSON/SSE são consumidos integralmente sob limite, sem streaming ao browser, parsing MCP, sanitização Markdown ou validação de DTO presumidos. Essas responsabilidades não foram escondidas na primitiva HTTP.

## Internacionalização

`integrationErrorMessage(code, locale)` resolve os 11 códigos em pt-BR. Códigos desconhecidos, malformados e herdados usam a tradução de `INTERNAL_ERROR`. Uma exceção não classificada recebe também `outcome: "unknown"`. O código define a chave e a tradução fica somente no JSON. Para outro idioma, registrar o catálogo na apresentação com as mesmas chaves e executar os testes.

Os textos existentes de Home/AI, Studio e Console são específicos dos produtos. `access.pt-BR.json` continua atendendo à prévia administrativa. Não há fluxo de autenticação real que justifique novo catálogo de acesso. Os testes verificam UTF-8, estrutura e conteúdo dos cinco catálogos. O Studio admite rótulos de ação vazios quando não há ação. A paridade exata com os códigos é verificada no catálogo de integração.

## Testes e reprodução

O projeto mantém Yarn 4.19.0. Na recuperação, o Corepack não tinha essa versão em cache. Com Node 24.24.0 e as dependências locais preservadas, foram usados os equivalentes abaixo em PowerShell, sem instalação ou alteração do lockfile.

```text
npm.cmd run test:bff
npm.cmd run test:bff:boundary
node_modules\.bin\tsc.cmd --noEmit --incremental false
node_modules\.bin\eslint.cmd .
npm.cmd run build
npm.cmd run test:bff:artifacts
git diff --check
```

O runner usa `node:test`, assertions, fetch/Response/streams nativos e type stripping. Imports relativos `.ts` usam `allowImportingTsExtensions` com `noEmit`. Node emite `MODULE_TYPELESS_PACKAGE_JSON` ao detectar ESM nos módulos TypeScript. O formato de módulos do projeto foi preservado.

O registro de testes resolve somente `server-only` para o marker já incluído em `next/dist/compiled/server-only`, respeitando `react-server`; a condição default continua lançando o erro original. Fetch global é bloqueado no runner, e todos os testes do transporte injetam mocks sem sockets.

`test:bff:boundary` cria uma fixture em `.next/bff-boundary-*`. Confirma que o servidor pode ler configuração, o cliente pode importar a apresentação e a compilação rejeita configuração no cliente. Verifica o caminho antes de remover somente a fixture criada. O resultado vai para o terminal, preservando a [evidência anterior](evidence/i01-i02/next-boundary.json).

`test:bff:artifacts` verifica a presença das quatro páginas geradas e procura destinos locais conhecidos, nomes de variáveis internas e um marcador sintético nos arquivos JS, HTML e RSC. Na [execução de recuperação](evidence/i01-i02/validation.json), o build recebeu o perfil TEST com os destinos sintéticos acima e `SERVER_ONLY_CHECK=bff-private-canary` no processo. A inspeção cobre esses padrões no build atual. Não comprova ausência de todo segredo possível em uma aplicação integrada.

## Limites e dependências mantidos

Não há Login, cookie, store, credencial, delegação, validação de sessão/capacidade, rate limiter, recorte público, cliente de CRUD, handshake MCP, memória de chat, status/refresh RAG, API route ou UI integrada. PROD e rede não local não são aceitos. O transporte não é uma barreira de autorização e não deve ser conectado a um handler sem os gates correspondentes.

Deadlines e limites são parâmetros de infraestrutura local/offline, não SLOs aprovados. O conflito com os 360s do modelo e o budget global continua aberto. Cancelar a espera não garante interrupção da operação remota; outcome unknown evita declarar ausência de execução.

O [roadmap](roadmap.md) separa a fundação offline do aceite integrado. Para desativar o uso local, basta deixar a fundação sem consumidores e retirar eventuais variáveis locais. Não há migração, estado remoto ou operação de negócio a reverter.
