# Especificações — Portfolio AI / Premium Concept

**Referência: 10/12/2026. Aprovação: pendente.** Extração pelo Figma MCP, complementada pela leitura do código e dos tokens. Não é autorização para implementação.

## 1. Metadados e origem

Arquivo: [Portfolio Platform — UI/UX](https://www.figma.com/design/kzLln3HAAZIpG8fmjRAQUj), equipe Pedro Santos's team, Starter. IDs e leituras estruturais estão em [figma-manifest.json](figma-manifest.json). O manifesto contém a inspeção inicial e refinamentos posteriores separados; os refinamentos e as medidas abaixo prevalecem sobre os valores anteriores.

| Estado | Frame confirmado | Conteúdo integral | Referência |
|---|---|---|---|
| AI-S01 / Empty | [8:32](https://www.figma.com/design/kzLln3HAAZIpG8fmjRAQUj?node-id=8-32) | 1440 × 1000 | [Render](premium-concept/empty-figma.png) |
| AI-S11 / Success ilustrativo | [8:83](https://www.figma.com/design/kzLln3HAAZIpG8fmjRAQUj?node-id=8-83) | 1440 × 1653 | [Render](premium-concept/success-figma.png) |

A referência de comparação é uma janela de 1440 × 1000, Light, escala 1. O sucesso tem conteúdo maior que a janela e deve rolar. A altura integral não é um limite de resposta nem uma altura fixa a reproduzir em React. Os frames da baseline são `5:2` e `7:2`, com 1440 × 1349 e 1440 × 2324. Os PNGs integrais originais têm largura de conteúdo de 1425, sem a barra de rolagem de 15; os PNGs de viewport têm 1440 e são usados na comparação. A baseline foi capturada de DOM congelado, não redesenhada.

Proveniência usada nas tabelas:

- **Figma**: propriedade efetivamente lida de um node ou estilo nativo.
- **Código**: implementação existente ou valor de `src/styles/design-tokens.css`.
- **Proposta**: adaptação recomendada para a futura implementação, sem execução.
- **Não verificado**: propriedade que não foi produzida/testada nesta atividade.

## 2. Estrutura compartilhada

```text
CareerAssistant / Premium Concept
├── Platform / Header
│   ├── Identidade neutra e descrição da plataforma
│   └── Navegação dos quatro destinos reais
├── CareerAssistant / Editorial workspace
│   ├── Identity rail
│   │   ├── Produto e subtítulo
│   │   ├── Público e finalidade
│   │   ├── Demonstration notice (instância)
│   │   └── Volte ao início
│   └── Empty presentation OU Conversation
│       ├── Controles / Nova conversa
│       ├── Conteúdo específico do estado
│       └── MessageComposer (instância)
└── Platform / Footer
```

| Região | Medida observada no Figma | Auto Layout / alinhamento |
|---|---|---|
| Frame Empty | 1440 × 1000 | Vertical, início; mínimo de altura de referência 1000 |
| Frame Success | 1440 × 1653 | Vertical, space-between, conteúdo natural sem espaço distribuído adicional |
| Header | 1440 × 120, y = 0 | Vertical; gap 16; padding T/R/B/L = 16/64/16/64 |
| Workspace Empty | 1440 × 810, y = 120 | Horizontal; início/início; gap 64; padding 48/64/48/64 |
| Workspace Success | 1440 × 1463, y = 120 | Mesmos gap, padding e alinhamentos |
| Identity rail | 480 × 490; x = 64, y = 48 no workspace | Vertical, gap 32; blocos textuais de 384 px |
| Coluna editorial | 768 px; x = 608, y = 48 no workspace | Vertical, gap 32 |
| Footer | 1440 × 70 | Horizontal, space-between; padding 24/64/24/64 |

Constraints lidas: `MIN/MIN`. Os frames usam Auto Layout e larguras fixas de referência; **não** foram verificadas constraints fluidas ou uma grade Figma responsiva. Margin não é propriedade nativa equivalente nesses agrupamentos: os intervalos são obtidos por padding, gap e posicionamento no canvas. As coordenadas absolutas no canvas servem apenas para organizar os quatro frames.

**Adaptação proposta:** Root Layout continua único; Header/Footer neutros. Workspace em CSS Grid com coluna contextual flexível e coluna de leitura limitada a 48rem. Em desktop de 1440 px, `padding: var(--ds-space-3xl) var(--ds-space-4xl)` e gap 64 reproduzem a referência. Coluna contextual: `minmax(0, 1fr)` com texto limitado a 24rem; leitura: até 48rem. No menor desktop, permitir redução da coluna contextual, sem congelar 480 px. Alturas decorrem do conteúdo; não converter 1000/1653 em limites de layout.

## 3. Estado inicial — AI-S01

Na coluna editorial, posições relativas ao seu início:

| Conteúdo | y / altura no Figma |
|---|---|
| Metadado inicial e Nova conversa | 0 / 44 |
| Apresentação: título e orientação | 76 / 126 |
| Pergunta demonstrativa | 234 / 103 |
| Composer | 369 / 277 |

O composer começa em y = 537 no frame e termina em 814. A sugestão contém exclusivamente a pergunta existente: “Quais são as principais competências técnicas de Pedro Santos?”. Selecioná-la deve preencher e focalizar o campo, sem envio automático. Envio vazio mantém AI-S01 e informa a restrição; não navegar ao sucesso por clique em campo vazio.

## 4. Estado de sucesso — AI-S11 ilustrativo

| Conteúdo | y / altura relativa à coluna |
|---|---|
| Controles / Nova conversa | 0 / 44 |
| UserMessage, autor e pergunta | 76 / 62 |
| AssistantMessage | 170 / 888 |
| Composer | 1090 / 277 |

A resposta contém a introdução ilustrativa, as quatro seções atuais, duas entradas de lista por seção e a ressalva final. Os textos derivam do catálogo e de `portfolio-ai-demo.ts`; não são uma nova resposta profissional. O autor do usuário usa 14 px; a pergunta, 24 px; o autor do assistente, 16 px; o corpo, 16 px. Rótulos, estrutura e separador distinguem os autores sem depender só de cor.

O composer começa em y = 1258 no frame: permanece no fluxo, acessível por rolagem e teclado na implementação futura. Não foi criado composer sticky ou sobreposto. Respostas maiores devem expandir o documento. Tabelas/código, quando existirem por contrato, deverão ter rolagem própria; não foram inventados exemplos desses conteúdos.

## 5. Tipografia extraída

Todos os estilos abaixo foram criados e lidos no Figma. Letter spacing observado = 0 px, equivalente a manter o espaçamento normal; não há token adicional de tracking. Pequenos decimais retornados para 120%/130% são arredondamento de ponto flutuante.

| Estilo | Fonte / peso | Tamanho / entrelinha | Token / classe |
|---|---|---|---|
| Heading XL | Geist SemiBold / 600 | 40 / 48 | `--ds-text-heading-xl`, `text-heading-xl` |
| Heading LG (disponível, não obrigatório nos frames) | Geist SemiBold / 600 | 32 / 38,4 | `--ds-text-heading-lg`, `text-heading-lg` |
| Heading MD | Geist Medium / 500 | 24 / 28,8 | `--ds-text-heading-md`, `text-heading-md` |
| Heading SM | Geist SemiBold / 600 | 20 / 26 | `--ds-text-heading-sm`, `text-heading-sm` |
| Body Large | Geist Regular / 400 | 18 / 27 | `--ds-text-body-lg`, `text-body-lg` |
| Body Default | Geist Regular / 400 | 16 / 24 | `--ds-text-body`, `text-body` |
| Body Medium | Geist Medium / 500 | 16 / 24 | `text-body font-medium` |
| Caption | Geist Regular / 400 | 14 / 21 | `--ds-text-caption`, `text-caption` |
| Metadata | Geist Mono Regular / 400 | 12 / 18 | `--ds-text-metadata`, `text-metadata font-mono` |

Hierarquia proposta para React: um `h1` Portfolio AI; `h2` da apresentação ou conversa/composer; autores em `h3`; seções da resposta em `h4`, conforme a estrutura existente. O tamanho visual não obriga novos níveis de título. Metadados de 12 px não substituem rótulos essenciais de controles.

## 6. Componentes nativos e estados

| Família | Existência confirmada / medidas | Limite |
|---|---|---|
| Send action `8:6` | Component set com Default/Hover/Focus/Disabled; alvo 184 × 44; radius 4 | Swatches visuais, sem lógica de validação |
| Focus `8:4` | Extensão 192 × 52; anel 2, afastamento 2; alvo interno 184 × 44 | Na futura implementação usar outline sem alterar o fluxo |
| Secondary action `8:11` | 160 × 44, radius 4; propriedade Label; usada em cópia e nova conversa | Cópia real não existe no Figma |
| Navigation link `8:13` | Texto variável, largura pelo conteúdo, alvo mínimo 44 | Links HTML reais continuam requisito do código |
| Demonstration notice `8:15` | 384 × 170; título, aviso e limitação; gap 8; regra superior | Sem indicador fictício de online/processamento |
| Suggested question `8:19` | 768 × 103; padding 24; gap 8; radius 8 | Uma pergunta suportada |
| MessageComposer `8:22` | 768 × 277; padding 24; gap 16; radius 12 | Campo representado visualmente |

No composer: campo com largura 720, altura de referência 96 (2 × espaço 48), label acima, placeholder de 14 px; texto digitado deverá usar corpo de 16 px na implementação. Rodapé com aviso de privacidade, gap 24 e ação principal. O estado Disabled representa indisponibilidade técnica, não a estratégia atual de validação de vazio, que mantém o botão acionável para explicar o problema.

Não há variantes nativas de active, feedback de cópia, erro ou Dark. Esses comportamentos estão especificados em [motion-specifications.md](motion-specifications.md), sem serem declarados como construídos. Não foram usados ícones decorativos ou novos assets; a iconografia existente poderá ser reutilizada se necessária e aprovada.

## 7. Mapeamento para Design Tokens

Valores Light observados nas variáveis/estilos e seus vínculos nos nodes premium. Geometrias de viewport/container são restrições de composição, não novos tokens globais. Nenhuma classe abaixo foi aplicada ao código de produção.

| Componente | Propriedade | Valor observado no Figma | Design Token | Classe disponível | Adaptação proposta | Origem | Observação |
|---|---|---|---|---|---|---|---|
| Frame | Fundo | #F8FAFC | `--ds-background` | `bg-background` | Preservar | Figma + código | Dark pelo atributo global |
| Composer, sugestão, Header/Footer | Superfície | #FFFFFF | `--ds-surface` | `bg-surface` | Preservar | Figma + código | Sem paleta paralela |
| Texto | Principal | #0F172A | `--ds-foreground` | `text-foreground` | Preservar | Figma + código | Resposta em fundo neutro |
| Texto auxiliar | Cor | #475569 | `--ds-muted-foreground` | `text-muted-foreground` | Preservar | Figma + código | Rótulos essenciais legíveis |
| Ação, assistente | Índigo | #4338CA | `--ds-primary`, escopo AI | `bg-primary` / `text-primary` | `data-module="portfolio-ai"` | Figma + código | Não aplicar ao html |
| Envio Hover | Fundo | #3730A3 | `--ds-primary-hover` | `hover:bg-primary-hover` | Apenas hover real | Figma + código | Sem dependência exclusiva de hover |
| Envio | Texto | #FFFFFF | `--ds-primary-foreground` | `text-primary-foreground` | Preservar | Figma + código | Par contrastante |
| Navegação ativa | Fundo neutro | #334155 | `--ds-primary`, global | `bg-primary` fora do módulo | Manter marca global | Figma + código | Não confundir com primary AI |
| Regras editoriais | Borda | #CBD5E1 / 1 | `--ds-border`, `--ds-border-width` | `border-border` + `var()` | Separador sem significado isolado | Figma + código | Não usar como único limite de input |
| Campo e ações secundárias | Borda | #64748B / 1 | `--ds-control-border`, `--ds-border-width` | `border-control-border` + `var()` | Preservar | Figma + código | Contraste não textual calculado |
| Foco | Anel / offset | #4338CA / 2 / 2 | `--ds-focus-ring`, `--ds-focus-width`, `--ds-focus-offset` | `outline-focus-ring` + `var()` | Outline externo, sem resize | Figma + código | Variante demonstrada |
| Espaçamento | Gap | 8/12/16/24/32/64 | `--ds-space-sm/md/lg/xl/2xl/4xl` | `gap-ds-*` | Manter escala | Figma + código | Zero significa ausência de intervalo |
| Workspace | Padding | 48 / 64 | `--ds-space-3xl/4xl` | `py-ds-3xl px-ds-4xl` | Reduzir nas telas menores | Figma + código | Não criar escala por módulo |
| Composer | Padding / gap | 24 / 16 | `--ds-space-xl/lg` | `p-ds-xl gap-ds-lg` | Flex vertical | Figma + código | Fluxo normal |
| Botões | Radius | 4 | `--ds-radius-sm` | `rounded-control` | Preservar | Figma + código | Campo/sugestão usam 8 |
| Sugestão / campo | Radius | 8 | `--ds-radius-md` | `rounded-card` | Preservar | Figma + código | Não criar novo raio |
| Composer | Radius | 12 | `--ds-radius-lg` | `rounded-panel` | Preservar | Figma + código | Sem sombra aplicada |
| Controles | Alvo mínimo | 44 | `--ds-target-min` | `min-h-(--ds-target-min)` | Permitir crescimento | Figma + código | Não congelar altura com texto ampliado |
| Leitura | Largura | 768 | 12 × `--ds-space-4xl` | `max-w-[calc(var(--ds-space-4xl)*12)]` | `width:100%`, máximo 48rem | Figma + código | Não é largura fixa móvel |
| Corpo | Fonte / tamanho | Geist / 16 | `--ds-font-sans`, `--ds-text-body` | `font-sans text-body` | Definir carregamento após aprovação | Figma + código | Baseline real usa fallback |
| Elevação | Sombra | Não aplicada | Nenhum necessário | Não aplicar shadow | Manter plano editorial | Figma | DS existente preservado |
| Motion | Duração / curva | Não aplicada às transições de frame | `--ds-duration-*`, `--ds-ease-standard` | `duration-(--ds-duration-fast) ease-standard` | Conforme tabela de motion | Código + proposta | Reset nativo é instantâneo |

As variáveis semânticas são aliases para 27 primitivas locais; 34 semânticas possuem escopos explícitos e sintaxe WEB. Os mesmos nomes CSS para primary global/AI dependem do contexto. Não há sugestão de novos tokens pendente.

## 8. Dark Mode e responsividade

**Código, não Figma:** Dark usa fundo #0F172A, superfície #1E293B, texto #F8FAFC, auxiliar #CBD5E1, borda #334155, controle #94A3B8, primary AI #A5B4FC, hover #C7D2FE e foreground #0F172A. Preservar `html[data-theme="dark"]` e o escopo local. Não foram criados frames Dark nem um segundo modo de variável no Starter.

**Proposta, não frames verificados:** usar o breakpoint existente `xl` como ponto de composição lateral quando houver largura suficiente. Abaixo dele, empilhar contexto e tarefa; manter leitura até 48rem, rótulos e aviso de demonstração. Tablet/mobile devem reduzir padding para os tokens 16/24/32, permitir wrap da navegação e dos botões e preservar texto digitado. Em 320 px, nenhum painel deve impor largura mínima de desktop. Não usar posição fixa que encubra foco ou teclado virtual.

Somente os frames desktop Light foram produzidos. Reflow, 200% de texto, teclado virtual e Dark da futura interface React continuam não verificados.

## 9. Acessibilidade e conteúdo

Pares calculados a partir dos tokens, sem alegar auditoria completa da árvore Figma: texto principal/fundo 17,06:1; auxiliar/fundo 7,24:1; branco/primary AI 7,90:1; branco/hover 9,93:1; borda de controle/superfície 4,76:1. No Dark previsto: primary/superfície 7,34:1 e foreground/primary 8,96:1. Detalhes de cálculo no manifesto.

Figma permite avaliar legibilidade, hierarquia visual, contraste de pares e tamanho dos alvos. Não prova foco DOM, tabulação, semântica HTML, live regions, Escape, leitor de tela ou redução de movimento. Após implementar: validar links reais, label/textarea, `aria-invalid` e descrições associadas, status moderados, foco após seleção/envio/reinício e cópia real com falha recuperável. Preservar a ausência de limite numérico de entrada não documentado.

Todos os textos profissionais e as respostas existentes foram reutilizados. Dois rótulos editoriais novos aparecem somente no conceito: `COMECE UMA CONVERSA` e `PERGUNTA DEMONSTRATIVA`; avaliar sua inclusão no catálogo pt-BR em uma futura tarefa aprovada. Os catálogos atuais não foram modificados.

## 10. Handoff e limitações

Preservar `CareerAssistant`, `DemoConversationFlow`, `Conversation`, `UserMessage`, `AssistantMessage`, `CopyResponseButton`, `MessageComposer` e os contratos existentes quando compatíveis. A coluna contextual pode ser markup do componente atual; cada frame Figma não exige novo componente React. Conteúdo continua como Server Component passado por composição; estado, teclado e cópia continuam nas regiões cliente necessárias. Nenhum endpoint ou contrato foi proposto.

Pontos para aprovação: composição assimétrica; carregamento de Geist; composer em fluxo no sucesso; alcance da mudança no Header/Footer; comportamento móvel e Dark. A baseline editável usa fontes substituídas pelo importador; os PNGs originais prevalecem na comparação. A cópia não é funcional no protótipo Figma. Apenas “Nova conversa” possui navegação nativa confirmada. Estados e transições adicionais são especificações, não recursos implementados.
