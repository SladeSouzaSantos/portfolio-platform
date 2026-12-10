# Implementação — Portfolio AI / Premium Concept

**10/12/2026 · branch `dev`.** A atividade 09 autorizou expressamente a implementação da proposta. O trabalho e as verificações técnicas estão concluídos; **a homologação visual final pelo usuário permanece pendente**. Este registro complementa a prototipação anterior, sem alterar suas evidências históricas.

## Referências e alcance

- Figma oficial: [Empty / AI-S01 — 8:32](https://www.figma.com/design/kzLln3HAAZIpG8fmjRAQUj?node-id=8-32) e [Success / AI-S11 — 8:83](https://www.figma.com/design/kzLln3HAAZIpG8fmjRAQUj?node-id=8-83).
- Leitura pelo MCP: contexto e screenshot dos dois frames; interação `11:40`, Nova conversa → Empty, instantânea. Nenhum frame foi editado.
- [Especificações finais](../figma-specs.md) prevaleceram sobre medidas intermediárias do manifesto; [motion](../motion-specifications.md), briefings, requisitos, catálogo documental e instruções 07/09 foram consultados.
- Next.js 16.5.1, React 19.3.1 e Tailwind CSS 4.3.3 existentes. Sem dependências, integração, persistência, Theme Provider ou alteração nos tokens.
- As quatro Skills locais e a Skill oficial Figma Design to Code orientaram composição, foco, transições específicas e revisão. Escalas alternativas, CSS das Skills, animações decorativas e bibliotecas adicionais foram descartados conforme o escopo.

## Componentes e arquivos

```text
src/app/portfolio-ai/
├── page.tsx                         # composição e metadados preservados
├── fonts.ts                        # novo: next/font/local, escopo do produto
└── fonts/                          # novo: dois WOFF2, duas licenças, manifesto e README
src/components/portfolio-ai/
├── CareerAssistant.tsx             # Server: composição e Grid local
├── CareerContext.tsx               # novo, Server: identificação e contexto
├── DemoConversationFlow.tsx        # Client: estado local e apresentação inicial
├── Conversation.tsx                # Server, recebido como ReactNode
├── UserMessage.tsx                  # Server: autor e pergunta editorial
├── AssistantMessage.tsx             # Server: resposta editorial integral
├── CopyResponseButton.tsx           # Client: Clipboard API e feedback
├── MessageComposer.tsx              # Client: campo, validação e envio
└── AssistantIcon.tsx                # preservado; não renderizado no conceito premium
```

Reutilizados e refatorados: os sete componentes existentes entre `CareerAssistant` e `MessageComposer`. Os contratos de dados e `responseToPlainText` permanecem intactos. A página continua Server Component, assim como a composição das mensagens. Apenas controlador, composer e cópia mantêm interatividade cliente.

Outros arquivos modificados: `src/utils/pt-BR.json` (somente `AI_START_CONVERSATION_LABEL` e `AI_DEMO_QUESTION_LABEL`), `README.md` da aplicação e `../README.md` deste conjunto de protótipos. Criados nesta pasta: este relatório, `validation-results.json` e oito PNGs. Nenhum arquivo foi removido. Não houve commit, push ou merge.

Root Layout, Header, Sidebar, Navigation, Footer, main, skip link, identificação da rota ativa, ErrorModal e os outros produtos foram preservados.

## Design Tokens consumidos

| Uso | Tokens / utilitários existentes |
|---|---|
| Tema e superfície | `background`, `surface`, `foreground`, `muted-foreground` |
| Marca e ações | `primary`, `primary-hover`, `primary-active`, `primary-foreground`, `link`, `link-hover`, escopo `data-module="portfolio-ai"` |
| Feedback | `error`, `info`, `success`, `disabled`, `disabled-foreground` |
| Bordas | `border`, `control-border`, `--ds-border-width` |
| Tipografia | `font-sans`, `font-mono`, `text-metadata/caption/body/body-lg/heading-sm/heading-md/heading-lg/heading-xl`, pesos normal/medium/semibold |
| Espaçamento | `ds-xs/sm/md/lg/xl/2xl/3xl/4xl` |
| Raios | `rounded-control` (4), `rounded-card` (8), `rounded-panel` (12) |
| Foco e alvos | `--ds-focus-ring/width/offset`, `--ds-target-min` |
| Transição | `--ds-duration-fast`, `--ds-ease-standard`; duração zero via preferência reduzida existente |

Leitura: 12 × espaço 4xl = 768px; texto contextual: 6 × 4xl = 384px; máximo do workspace: 20 × 4xl + 2xl = 1312px; gap desktop: 4xl = 64px. Ações secundárias: mínimo de 2 × 4xl + 2xl = 160px em `sm`; envio: mínimo de 3 × 4xl − sm = 184px em `sm`. Campo: mínimo de 2 × 3xl = 96px. Todas as dimensões podem crescer; não existem alturas fixas de frame ou de mensagem.

O Grid do produto expande localmente a área de leitura sem modificar o container compartilhado do `main`. O limite proporcional de 70% na segunda coluna reserva espaço para o contexto quando o texto aumenta; no desktop padrão prevalece o máximo de 768px. São restrições de composição, sem escala paralela de tokens. Nenhuma sombra ou ícone foi aplicado.

## Composição, responsividade e tema

Em `xl`, contexto flexível e leitura de até 768px; em 1440px, colunas de 480/768px e gap de 64px. Em 1280px, contexto de 320px e leitura de 768px. Abaixo de `xl`, contexto e conversa são empilhados na ordem do DOM. Padding dos controles usa 16px em telas estreitas e 24px a partir de `sm`. Ações podem ocupar a largura disponível, quebrar linha e aumentar de altura. A resposta e o composer permanecem no fluxo, sem sticky ou sobreposição.

Light e Dark usam exclusivamente os tokens de `html[data-theme]` e a identidade local. Dark e versões móveis são adaptações implementadas, pois não há frames próprios aprovados para esses cenários. Não foi criado seletor de tema. O estado React é mantido durante redimensionamento e mudança do atributo de tema.

## Tipografia

Geist e Geist Mono locais, versão interna 1.401, eixos 100–900, 59.644 bytes somados. Carregamento nativo por `next/font/local` com `display: swap`, arquivos versionados e licença OFL 1.1. A cobertura de todos os textos AI atuais foi verificada; hashes, origem e licenças estão no [registro das fontes](../../../../../src/app/portfolio-ai/fonts/README.md).

As variáveis geradas vinculam as famílias carregadas aos tokens tipográficos existentes somente no wrapper do AI. Não houve edição dos arquivos de tokens ou estilos globais. A verificação do build encontrou recursos/preload dessas fontes somente no payload de `/portfolio-ai`; as outras rotas continuam com seus fallbacks. Não há download de fontes durante a compilação ou dependência de CDN no runtime.

## Comparação visual

Capturas em Chromium, viewport 1440 × 1000, escala 1 e Light. As imagens integrais têm largura de conteúdo de 1425px, sem a barra de rolagem de 15px; as capturas de primeira dobra preservam 1440px. O indicador do Next.js DevTools foi ocultado apenas na captura. O foco foi retirado pelo teste somente para comparar os controles no estado Default; o comportamento de foco da aplicação foi validado separadamente.

| Medida | Figma | React verificado |
|---|---|---|
| Contexto / leitura / gap | 480 / 768 / 64 | 480 / 768 / 64 |
| Início do workspace | y=168 | y=201, devido à estrutura compartilhada preservada |
| Composer inicial, relativo à leitura | y=369, h=277 | y=369, h=277 |
| Fim do composer inicial | y=814 | y=847; disponível na primeira dobra de 1000px |
| Pergunta enviada | h≈62 | h≈61,8 |
| Resposta editorial | h=888 | h=888 |
| Composer sucesso, relativo à leitura | y=1090, h=277 | y≈1089,8, h=277 |
| Documento integral Empty | 1000 | 1004 |
| Documento integral Success | 1653 | 1725 |

| Estado | Figma preservado | React / primeira dobra | React / integral |
|---|---|---|---|
| Empty | [1440 × 1000](../premium-concept/empty-figma.png) | [1440 × 1000](empty-1440x1000.png) | [1425 × 1004](empty-full.png) |
| Success | [1440 × 1653](../premium-concept/success-figma.png) | [1440 × 1000](success-1440x1000.png) | [1425 × 1725](success-full.png) |

Evidências adicionais: [Dark desktop](success-dark-1440x1000.png), [Empty Dark 390](empty-dark-390-full.png), [Success Dark 390](success-dark-390-full.png) e [320px / texto 200%](empty-320-text-200-full.png).

Diferenças justificadas:

- Header e navegação ocupam 153px em conjunto, contra 120px no Figma. Foram mantidos para preservar a aparência dos demais produtos e evitar navegação duplicada. O mesmo vale para largura, tipografia e alinhamento do Footer. A diferença de 72px na altura integral do sucesso resulta de 33px no topo, 16px no padding inferior compartilhado e 23px no Footer.
- O container usa a geometria do viewport; com a barra de rolagem nativa, as coordenadas horizontais do DOM diferem em até 7,5px da referência. Larguras das colunas e gaps permanecem iguais. Captura integral e viewport também podem apresentar essa diferença de scrollbar.
- Listas usam marcadores HTML nativos com indentação de token, em lugar do caractere bullet incorporado ao texto do Figma. O link de retorno mantém sublinhado e alvo mínimo de 44px. O campo é um textarea nativo redimensionável, com digitação de 16px e placeholder de 14px.
- Confirmações de envio/reinício usam status acessível sem bloco visual adicional. Erros de entrada e perguntas sem demonstração continuam visíveis; feedback de cópia real também pode aumentar naturalmente a resposta.
- Alturas não foram forçadas para reproduzir frames. Texto ampliado, validação e respostas extensas aumentam o documento. Rasterização e a versão local das fontes podem produzir pequenas diferenças tipográficas.

## Evolução em relação à baseline

A baseline React tinha contexto e tarefa empilhados em uma coluna, pergunta em balão, resposta em card com sombra e ícones e composer mais abaixo. A versão premium mantém contexto lateral estável, substitui balão/card por autores, tipografia e separadores, reduz a repetição de descrição e apresenta o composer inicial dentro da primeira dobra de referência.

As capturas integrais históricas tinham 1349px no Empty e 2324px no Success; as atuais têm 1004px e 1725px. São composições distintas, não uma comparação pixel a pixel. O conteúdo demonstrativo, seus quatro tópicos, oito itens e ressalvas foram preservados integralmente. Stitch e baseline permanecem sem alterações.

## Interações preservadas

Sugestão preenche e focaliza sem enviar; validação vazia permanece acionável; apenas a pergunta exata com espaços externos opcionais abre o exemplo. Pergunta não suportada conserva rascunho e conversa. Nova conversa limpa os estados e retorna o foco ao campo. Enter no campo mantém a quebra de linha nativa. Não há espera artificial ou streaming.

Hover usa somente transições de cor/borda de 120ms com a curva do DS; não altera dimensão ou posição. Foco é instantâneo, externo e com afastamento. Cópia usa resultado real da Clipboard API, texto de estado imediato e bloqueio por referência contra concorrência. Movimento reduzido resulta em 0ms; troca de conversa é imediata.

## Validações

Resultados estruturados e medidas: [validation-results.json](validation-results.json).

| Verificação | Resultado |
|---|---|
| Fluxos funcionais | 19 verificações aprovadas: estado inicial, espaços, pergunta não suportada, seleção por teclado, envio válido, conteúdo integral, rascunho, cópia, falha, concorrência, reinício, foco, teclado, motion e recarga |
| Cópia real | 1237 caracteres normalizados; somente introdução, títulos, descrições, itens e ressalva da resposta |
| Microinterações | 2/2 verificações adicionais aprovadas: hover altera a cor sem redimensionar o envio; contexto de toque emulado não depende de hover. Regras de hover limitadas a `pointer: fine` e `hover: hover` |
| Falha e concorrência | Clipboard negada simulada no navegador mostrou erro recuperável; Promise controlada recebeu uma única chamada após três acionamentos |
| Responsividade | 48/48: 1440, 1280, 1024, 768, 390 e 320px × Light/Dark × Empty/Success × texto 100%/200%; sem rolagem horizontal ou controles fora do viewport |
| Texto ampliado | `font-size: 200%` na raiz durante o teste; reflow, relações ARIA e controles preservados. Não equivale a um teste manual do zoom do navegador |
| Áreas de interação | Mínimo medido de 44px; 88px no teste de texto 200% |
| Acessibilidade | Um main e um h1 por rota; títulos e autores identificados; label/textarea e descrições existentes; aria-invalid e status; Tab/Shift+Tab, Enter, foco visível e skip link verificados |
| Contraste calculado | 22 pares aprovados. Light: texto 17,06:1; auxiliar 7,24:1; ação 7,90:1; borda/campo 4,55:1. Dark: texto 17,06:1; ação 8,96:1; borda/superfície 5,71:1. Valores completos no JSON |
| Quatro rotas | 8 cenários Light/Dark e 4 verificações adicionais de navegação/skip link aprovados; rota ativa preservada |
| Chrome DevTools | DOM, famílias carregadas, fonte digitada de 16px e relações acessíveis inspecionados; console sem erros/avisos |
| Next.js DevTools | `configErrors: []`, `sessionErrors: []`; quatro rotas App Router confirmadas |
| `yarn tsc --noEmit` | Aprovado |
| `yarn eslint .` | Zero erros, quatro avisos preexistentes no hook `guardModernizeDelegation.mjs`; nenhum aviso novo |
| `yarn build` | Aprovado; quatro rotas da aplicação continuam pré-renderizadas estaticamente |
| Git e arquivos novos | `git diff --check` aprovado; `git diff --stat` e `git status --short` conferidos: 10 modificados, 18 novos, nenhum removido. Textos novos também verificados para espaços finais |
| Preservação | Hashes dos arquivos anteriores em `src/` e protótipos conferidos; somente componentes AI, catálogo da aplicação e README de rastreabilidade alterados; tokens, dados, Stitch, baseline e demais artefatos Figma preservados |

O Context7 não estava exposto entre as ferramentas da sessão. A API de fontes foi verificada na documentação incluída no pacote Next.js instalado; as operações Figma seguiram a Skill oficial. Nenhuma ferramenta ou dependência foi instalada para contornar essa limitação.

Houve um aviso transitório de hidratação durante uma captura antecipada: o Playwright aplicou `caret-color: transparent` ao campo enquanto a hidratação ainda ocorria. A captura foi refeita após aguardar a página; Chrome, recarga e diagnóstico final do Next não reproduziram o aviso. Não foi introduzido estilo inline no código da aplicação para contorná-lo.

## Limitações e próximos passos

Pendente: homologação visual final pelo usuário e eventual autorização de refinamento global de Header/Footer. Leitores de tela, Safari/Firefox e teclado virtual em dispositivo físico não foram testados. Os testes de contraste, DOM e teclado não constituem certificação integral WCAG 2.2 AA. A Clipboard API continua sujeita a contexto seguro e permissões reais do navegador, com recuperação manual acessível.

Sugestão de commit: `feat(portfolio-ai): implementa composição premium aprovada no Figma`.
