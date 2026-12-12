# MCP Portfolio Server — Developer Console demonstrativo

Implementação da rota `/mcp-portfolio-server`, em 11/12/2026, na branch `dev`. Substitui a apresentação provisória por uma interface administrativa **demonstrativa**. Não existe conexão, autenticação, autorização, descoberta ou execução MCP real nesta etapa.

## Fontes e decisões

Foram consultados `AGENTS.md`, briefing, briefing de design, requisitos MCP-R01–R15 / MCP-S01–S30 e catálogo documental `utils/pt-BR.json`, além dos prompts 07/10 e das skills Emil Design Engineering, Transitions.dev e Transitions Polish.

Referências funcionais: [Postman — requisição e resposta](https://learning.postman.com/docs/getting-started/quick-start), [Swagger UI — contratos e operações](https://swagger.io/open-source/swagger-ui/) e [MCP Inspector](https://modelcontextprotocol.io/docs/tools/inspector). A composição adapta catálogo, parâmetros e resultado, sem copiar marcas, recursos ou código desses produtos. A referência complementar de Awwwards foi [The Need for Speed](https://www.awwwards.com/brainfood-mobile-performance-vol3.pdf), sobre desempenho e movimento de interface; não foi reproduzido um layout premiado nem atribuída premiação à implementação.

O briefing inicial cita Inter/JetBrains Mono, enquanto o briefing de design atualizado e o pedido de implementação determinam Geist/Geist Mono. Foi seguida a orientação atual: fontes locais existentes, com declaração própria no MCP e reutilização dos arquivos licenciados já presentes no projeto. O tema não é forçado para escuro: ambos os modos são preservados, respeitando a preferência compartilhada. A marca usa `data-module="mcp-console"` e os tokens ciano existentes.

Os nomes das dez ferramentas vêm do briefing. Seus parâmetros, schemas, limites e resultados são exemplos criados para a interface e identificados como **não verificados no servidor**. O JSON Schema inclui esse aviso em `$comment`. Os textos de aplicação reutilizam, quando pertinentes, os títulos e a mensagem de demonstração do catálogo documental. Mensagens de falha foram contextualizadas como prévias para não afirmar eventos de rede que não ocorreram. O catálogo documental original foi preservado.

## Interface e comportamentos

- **Visão geral:** origem local dos dados, ausência de sessão, versão/protocolo não negociados e capabilities não consultadas. Sem gráficos, métricas ou saúde de infraestrutura fictícios.
- **Explorador:** dez ferramentas, busca por nome/finalidade, filtro de domínio, seleção e inspeção do schema. Pesquisa sem correspondências é diferente de catálogo vazio.
- **Playground:** formulário, JSON textual preservado e JSON Schema; validação local; escolha explícita de cenário; execução de funções locais; resultados formatados expansíveis ou JSON com destaque de sintaxe.
- **Histórico:** começa vazio; guarda somente ações realizadas pelo usuário, até 20 registros em memória. Identificadores `demo-*`, ferramenta, ambiente `demo-local`, horário e duração efetivamente medida do cálculo local. Inspeção restaura o snapshot, sem nova execução. Limpeza exige confirmação e preserva o resultado atual.
- **Configurações:** explicam a integração pendente e oferecem um laboratório de estados. A prévia “Sessão negociada” não altera a conexão real, que continua não configurada. Prévias de catálogo vazio, carregando, erro e desatualizado bloqueiam execução até restaurar os exemplos.

Desktop usa três regiões; tablet apresenta catálogo recolhível e duas colunas para parâmetros/resultados; mobile empilha os painéis, com seletor nativo de área e catálogo recolhível. Em 320 px, o acionador do catálogo é compacto, com nome acessível completo; avisos redundantes do topo são reduzidos sem ocultar a identificação demonstrativa ou o estado real da conexão. JSON e listas têm rolagem interna quando necessário. Não foi implementado redimensionamento manual por arraste.

Os estados de resultado incluem sucesso, vazio válido, erro da ferramenta, falha de transporte, erro de protocolo, timeout, ferramenta indisponível, resultado desconhecido, trecho limitado e formato não suportado. As prévias de timeout e resultado desconhecido explicam o significado em uma futura integração; não afirmam que houve envio ou cancelamento remoto. Não há repetição automática.

### Parâmetros e dados

`src/data/mcp-console-demo.ts` define contratos TypeScript e fixtures; `src/lib/mcp-console-demo.ts` contém validação e execução local. Componentes não contêm uma lista paralela de contratos nem integram serviços remotos.

Cada ferramenta mantém um único rascunho textual, compartilhado pelos modos JSON/formulário e preservado entre seleções. JSON inválido, campos desconhecidos, tipos não representáveis ou datas incompatíveis bloqueiam a conversão para formulário; os valores não são descartados ou convertidos silenciosamente. Campos opcionais podem ser omitidos explicitamente. Ausência, string vazia, null e zero não são tratados como equivalentes.

A validação cobre apenas o subconjunto ilustrativo implementado: objeto raiz, campos conhecidos, obrigatoriedade, string, inteiro, enum, mínimo/máximo e datas de calendário, incluindo ordem das datas. Um intervalo de zero dias é sucesso. O editor preserva o texto, mas bloqueia validação/execução acima de 12.000 caracteres. Isso é um limite da demonstração, **não um limite atribuído ao servidor**. Não é um validador geral de JSON Schema.

O motor local usa somente uma lista fixa de funções. Nenhum JSON é executado como código. Dados são renderizados como texto React, sem HTML arbitrário, scripts ou carregamento de recursos remotos. Não há entrada de comandos, URLs, tokens, credenciais ou informações privadas. Todas as organizações e registros das fixtures são fictícios e rotulados como exemplos.

As fixtures pequenas são processadas sincronamente, sem atraso artificial de rede ou callback de execução pendente após navegação. A representação de processamento está preparada nas propriedades dos componentes; o motor local não cria uma espera para exibi-la. O tempo mostrado mede somente o cálculo local, com indicação `< 1 ms` quando pertinente. Há guarda contra execução concorrente e contra duplo clique. O foco é aplicado após o commit do React. Nenhum parâmetro é persistido em `localStorage`; recarregar encerra o histórico demonstrativo.

### Acessibilidade e movimento

A aplicação mantém um único `main` e `h1`, regiões nomeadas, hierarquia de títulos, labels, legendas, descrições e erros associados. Validação informa caminhos como `$.technology` e focaliza o campo correspondente. O resultado recebe foco após ação explícita. A limpeza do histórico restaura foco ao acionador ao cancelar e ao título ao confirmar.

O editor usa `textarea` nativo, sem captura de Tab, e os resultados permanecem selecionáveis. Objetos/arrays usam `details/summary` nativos. O `Tooltip` compartilhado é reutilizado no botão de cópia. Cópia confirma sucesso somente após `navigator.clipboard.writeText`; falha é anunciada e orienta seleção manual, sem provocar overflow mobile. A cópia do cenário limitado é explicitamente “Copiar trecho JSON”.

GSAP apresenta somente o cabeçalho da ferramenta e o estado do resultado, com intensidade discreta: duração existente de 200 ms, curva dos Motion Tokens, opacidade e deslocamento de 4 px no resultado, derivado da escala de espaçamento. Não há revelação por palavras ou animação do editor. Interação, foco, resize e movimento reduzido concluem a apresentação. `useGSAP`, escopo, `revertOnUpdate` e remoção de listeners/assinaturas fornecem cleanup. A cópia depende dos dados originais, nunca do DOM animado.

Header, Footer, navegação, ThemeToggle, preferências, AmbientBackground e transições entre páginas são reutilizados pelo Root Layout, sem alteração de seus componentes. Home e Portfolio AI não receberam alterações de interface ou código.

## Rastreabilidade dos requisitos

| Requisitos / estados | Situação nesta etapa |
|---|---|
| MCP-R01–R04; MCP-S01–S02 | Autenticação, autorização e política de rede reais pendentes. Nenhuma proteção fictícia ou dado protegido é apresentado |
| MCP-R05 | Fixtures limitadas, renderização textual e nenhuma execução de código/HTML |
| MCP-R06–R07; MCP-S03–S08 | Conexão real não configurada; prévias independentes em Configurações. Negociação, expiração e transporte reais pendentes |
| MCP-R08; MCP-S09–S13 | Catálogo local, filtros e prévias de loading/empty/error/stale; atualização real e paginação pendentes |
| MCP-R09–R10; MCP-S15–S17 | Subconjunto ilustrativo validado, rascunho único e conversão sem perda. Schemas complexos e validação geral pendentes |
| MCP-S14 | Uma ferramenta de exemplo é pré-selecionada; não há catálogo remoto ou seleção inicial indeterminada |
| MCP-S18 | Operações de efeito não existem nas fixtures. Confirmação de execução remota depende dos contratos futuros |
| MCP-R11–R12; MCP-S19–S25 | Trabalho local, correlação, bloqueio de duplicação e estados distintos. Sem cancelamento, HTTP ou retentativa remota |
| MCP-R13; MCP-S26 | Viewer limitado às fixtures, expansão, rolagem e prévias de truncamento/formato desconhecido. Respostas remotas grandes e erros compostos pendentes |
| MCP-R14; MCP-S27–S28 | Histórico real das ações locais, em memória, com escopo explícito e confirmação de limpeza; persistência/autorização/retenção reais pendentes |
| MCP-S29 | Ambiente demonstrativo fixo; não há mudança de ambiente real ou configuração de destino |
| MCP-R15; MCP-S30 | Teclado, foco, labels, erros, temas, movimento reduzido, resultados expansíveis, cópia e alternativa manual |

## Arquivos

Criados em produção:

```text
src/app/mcp-portfolio-server/
  console.css
  fonts.ts
src/components/mcp-console/
  DeveloperConsole.tsx
  ConsoleIcon.tsx
  ConsoleMotion.tsx
  ConsolePanels.tsx
  ToolCatalog.tsx
  ToolInspector.tsx
  ResultPanel.tsx
  JsonViewer.tsx
src/data/mcp-console-demo.ts
src/lib/mcp-console-demo.ts
src/utils/mcp-console.pt-BR.json
```

`src/app/mcp-portfolio-server/page.tsx` substitui `ModulePage` pelo novo console, preservando os metadados. Documentação: README da aplicação, índice dos protótipos e este diretório. Nenhum arquivo existente foi removido. `ModulePage` continua disponível para Knowledge Service. Dependências, Yarn lock, tokens globais e componentes compartilhados não foram alterados.

## Validações e evidências

- `yarn tsc --noEmit`: aprovado.
- `yarn eslint .`: sem erros; quatro avisos preexistentes em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`.
- `yarn build`: aprovado, com as quatro rotas e página de erro estáticas.
- `git diff --check`: aprovado; status e diff final conferidos.
- Next.js DevTools: sem erros de configuração ou runtime.
- Playwright/Chrome: matriz funcional, cópia, seleção, teclado, histórico, estados, temas e responsividade. Arquivos JSON registram os resultados completos.

`validate.cjs` contém 77 checks. `verify-details.cjs` contém 9 checks adicionais para cópia, falha de permissão, seleção, duplo clique, foco e contraste. `record-and-navigation.cjs` contém 4 verificações de navegação: console extenso → Home com os dois snapshots direcionais, Home sem salto vertical, manutenção da instância do fundo e restauração de resultado/scroll ao voltar, sem reaplicar uma solicitação de foco já atendida. Total: 90 verificações.

Viewports exercitados: 1440, 1024, 768, 390 e 320 px, em claro e escuro. Há capturas de entrada/resultado em cada combinação, além dos estados de catálogo e execução. As quatro rotas foram abertas; a navegação nativa do console para Home também foi amostrada. O navegador não registrou erros JavaScript ou de recursos nas rodadas aprovadas. As requisições observadas foram GET para a própria aplicação; nenhuma requisição de negócio ou host externo foi acionado.

Os contrastes medidos foram 7,57:1 / 9,85:1 para texto secundário e 5,35:1 / 12,31:1 para a ação principal, respectivamente em claro/escuro. A cópia foi comparada com todos os dados do JSON; no Windows, a área de transferência normaliza LF para CRLF. Essa diferença de final de linha é normalizada nos checks, sem alterar os dados ou a implementação de cópia.

- [Desktop escuro com resultado](1440-dark-result.png)
- [Mobile claro com resultado](320-light-result.png)
- [Falha de cópia em 320 px](320-copy-error.png)
- [Gravação curta](developer-console.webm)
- [Resultados funcionais](validation-results.json), [detalhes](details-results.json) e [navegação](navigation-results.json)

Os scripts usam o Playwright já disponível no cache de ferramentas, via `PLAYWRIGHT_PATH`, e Node. Não adicionam dependências de teste à aplicação. Executar com o servidor em `localhost:3000`; não executar build simultaneamente às validações de navegador. Este diretório continua excluído da aplicação, do Tailwind e da análise automática de TypeScript/ESLint.

## Pendências e limites

Backend, intermediário seguro, autenticação/autorização, ambientes autorizados, descoberta real, versões/capabilities, contratos oficiais, schemas complexos, timeout/cancelamento/reconciliação remota, paginação, persistência e redação de dados de histórico permanecem para integração futura. Nenhum requisito de segurança de servidor é considerado cumprido por controles de interface.

Não foram testados Safari, Firefox, aparelhos físicos ou leitor de tela real. Os checks não equivalem a certificação completa de acessibilidade nem a medição de FPS. Redimensionamento manual de painéis, editor avançado e virtualização de resultados remotos não foram implementados.

Sugestão de commit:

```text
feat(mcp-console): implementa Developer Console demonstrativo

Adiciona catálogo, Playground, validação local, resultados e histórico
com contratos ilustrativos, acessibilidade e preferências compartilhadas.
```

Nenhum commit, merge ou push executado.
