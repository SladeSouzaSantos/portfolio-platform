# Interações e motion — proposta

Referência: 10/12/2026. Sem implementação React. Requisitos e tokens existentes prevalecem sobre os catálogos das Skills. Não há animação de processamento, streaming, presença online ou progresso fictício.

## Tokens utilizados como referência

| Token existente | Valor no código | Uso proposto |
|---|---|---|
| `--ds-duration-fast` | 120 ms | Hover de cor e borda, se ponteiro preciso |
| `--ds-duration-normal` | 160 ms | Feedback visual localizado de cópia, opcional |
| `--ds-duration-slow` | 200 ms | Disponível, sem necessidade identificada nesta proposta |
| `--ds-ease-standard` | cubic-bezier(0.4, 0, 0.2, 1) | Curva para as transições acima |
| `--ds-focus-width` / `--ds-focus-offset` | 2 / 2 px | Indicador de foco instantâneo |

O CSS existente reduz as três durações a 0 ms em `prefers-reduced-motion: reduce`. Não foram importados `_root.css`, tokens de escala/blur, springs ou biblioteca de motion. “Instantâneo” significa atualização sem transição, não um novo token de duração.

## Especificações por interação

| Elemento / evento | Estado inicial → final | Propriedades | Duração / curva | Finalidade e tokens | Movimento reduzido / teclado | Situação |
|---|---|---|---|---|---|---|
| Sugestão / clique ou Enter | Campo vazio → rascunho com pergunta exata | Valor e foco, sem movimento | Instantâneo | Confirmar seleção sem enviar; `--ds-focus-*` | Mesmo resultado imediato | Especificado; comportamento já existe no React atual |
| Sugestão / hover | Repouso → destaque | Cor/borda, sem elevar | 120 ms / standard | Identificar ação; primary e control-border | 0 ms; não exigir hover | Especificado |
| Campo / foco | Repouso → foco visível | Outline | Instantâneo | Preservar orientação; focus-ring/width/offset | Nunca ocultar | Variante de foco do envio representada; campo funcional só no código |
| Envio / clique | Rascunho suportado → conversa ilustrativa | Troca de conteúdo | Instantâneo | Evitar latência inventada; sem loading | Instantâneo | Especificado; não ligado no Figma para não simular envio vazio |
| Apresentação → conversa | AI-S01 → AI-S11 ilustrativo | Substituição do conteúdo | Instantâneo | Manter coluna de identidade e geometria da leitura | Sem slide, scale ou blur | Especificado |
| Resposta / exibição | Conteúdo ausente → resposta integral | Conteúdo | Instantâneo | Leitura e disponibilidade imediatas | Mesmo comportamento | Sem reveal por palavra ou stagger |
| Copiar / início | Idle → copying enquanto a Clipboard API está pendente | Rótulo, busy e bloqueio de repetição | Imediato, sem tempo mínimo | Estado real da operação | Mesmo comportamento | Especificado; cópia real somente no React |
| Copiar / resolução | Pending → sucesso ou erro real | Texto do status; cor pode transicionar | Status imediato; cor opcional 160 ms / standard | Informação local; success/error | 0 ms, texto e anúncio permanecem | Nenhum sucesso de cópia simulado no Figma |
| Nova conversa / clique | Success → Empty | Navegação/troca de estado | Instantâneo | Limpar estado local, rascunho e feedback de cópia | Na implementação, foco volta ao campo sem animação | **Ligação nativa Figma confirmada** |
| Envio / hover | Default → Hover | Background | 120 ms / standard | primary → primary-hover | 0 ms; somente hover:hover e pointer:fine | Variantes visuais nativas, sem Smart Animate |
| Envio / active | Repouso → pressão | Background | Imediato | primary-active reutiliza hover | Sem scale/translate | Especificado; sem variante Active criada |
| Controle / indisponibilidade | Disponível → Disabled | Disponibilidade, rótulo e cores | Imediato | disabled e disabled-foreground | Estado continua identificável | Variante visual criada; não associar automaticamente a texto vazio |
| Envio vazio | Campo vazio/espaços → validação local | Texto associado e aria-invalid | Imediato | `--ds-error`, sem shake | Foco no campo; feedback acessível | Especificado, preservando o comportamento atual |
| Pergunta sem exemplo | Rascunho → mensagem informativa | Texto do status | Imediato | `--ds-info`; preservar rascunho e conversa anterior | Sem movimento | Especificado |
| Redimensionamento / tema | Composição atual → nova composição/tema | Layout natural / cores | Sem animação de layout ou tema | Preservar rascunho e acesso aos controles | Evitar transições durante zoom/teclado virtual | Recomendações para futura implementação |

## O que foi efetivamente prototipado

No Figma, a instância **Nova conversa** do frame Success (`8:113`) tem trigger `ON_CLICK`, ação `NAVIGATE_TO`, destino Empty (`8:32`), transição `INSTANT` e `resetScrollPosition: true`. A interação foi lida de volta pelo MCP; ID `11:40`.

As quatro variantes de envio são swatches nativos, não um circuito de interações. Não foram criados frames de rascunho, erro, cópia ou loading. O plano permite navegação simples; não foi necessário upgrade. Uma tentativa de estado auxiliar de rascunho não passou pela resolução da camada interna e foi descartada na transação; esse estado não existe no arquivo entregue.

O Figma não restabelece foco DOM nem executa a Clipboard API da aplicação. A navegação prototipada ilustra a troca de tela; foco, limpeza de estado e anúncios continuam requisitos da implementação futura.

## Revisão das recomendações

Foram adotados: propósito antes de duração, ausência de atraso no teclado, transições específicas e foco estável. Foram rejeitados: bounce, animação perpétua, skeleton sem espera real, blur no texto, shake de validação e dissolução do rascunho. A escala da Transitions.dev não substitui os 120–200 ms existentes.

A identidade contextual e o início da leitura foram alinhados verticalmente nos dois frames para evitar um salto gratuito. O foco foi refinado para anel externo com afastamento real. Não há animação que bloqueie uma ação frequente. A preferência de movimento reduzido deverá ser verificada no navegador após a implementação, pois os frames estáticos não a comprovam.

## Evolução posterior — atividade 10

Em 10/12/2026, o usuário autorizou novo refinamento visual e interativo. As tabelas anteriores registram a proposta histórica e a implementação da atividade 09; não foram reescritas. A atividade 10 evolui as entradas instantâneas para coreografias curtas com GSAP Timeline, SplitText em um título e CustomEase; mantém o resultado funcional imediato, a cópia pelos dados originais e o fluxo natural do documento.

Novos tokens semânticos de entrada, stagger, deslocamento, escala e curva complementam os tokens existentes. Foram acrescentados cursor compartilhado, feedback de pressão e ícones, além de um seletor global Claro/Escuro/Sistema com persistência local. Movimento reduzido, foco, interação e resize encerram a apresentação sem reocultar mensagens. A biblioteca é carregada exclusivamente no AI, e sua falha não bloqueia ações.

Especificação atual, consumidores, resultados, comparação e evidências: [Motion refinement](../motion-refinement/README.md). Os frames Figma, o Stitch e as capturas das atividades anteriores permanecem preservados. A homologação visual final pelo usuário segue pendente.

## Refinamento de balões e topo — 11/12/2026

O pedido posterior de refinamento pontual autoriza evoluir a apresentação editorial dos frames históricos para uma conversa com balões. As referências originais permanecem preservadas; não há alegação de atualização dos frames no Figma.

- A conversa passa a uma lista ordenada com um balão por mensagem. A pergunta entra à direita; a resposta rica entra como uma única superfície à esquerda.
- A entrada GSAP da resposta desloca somente o balão. Seus blocos internos usam opacidade e stagger, evitando deslocamentos sobrepostos. SplitText permanece restrito ao primeiro título curto e é revertido ao concluir ou interromper.
- Durações, easing, distâncias, escala, feedback de cópia e redução de movimento consomem os mesmos tokens. Nenhum Motion Token novo foi criado nesta etapa.
- O topo usa navegação expandida em `xl` e disclosure nativo nas telas menores. A abertura do menu é imediata, sem animação adicional. Tema e cópia usam ícones com nomes acessíveis no mobile.
- Evidências, arquivos e resultados atuais: [refinamento dos balões e topo](../chat-bubbles-refinement/README.md). As medições da etapa anterior de motion são históricas; não representam uma nova medição deste bundle.

## Acessibilidade, cópia e preparação de processamento — 11/12/2026

O refinamento posterior preserva as superfícies aprovadas. A cópia usa um botão de ícone com alvo estável, tooltip por hover/foco e estados derivados da Clipboard API. A confirmação desenha o traço somente após sucesso; a região de status anuncia processamento, sucesso ou erro. Tooltip aceita Escape e respeita os limites do viewport.

A revelação principal passa a usar SplitText nos quatro títulos curtos, com `aria: auto` e revert ao concluir/interromper. Parágrafos e seções entram por blocos com deslocamento de `--ds-space-xs`. Não há fragmentação de listas ou revelação palavra a palavra da resposta extensa. Foco em controles, inclusive antes da montagem do efeito dinâmico, impede animações tardias.

`AssistantProcessing` e `AssistantReply` ficam preparados para estados reais por Props. Sua demonstração é isolada dos entrypoints do Next.js: a superfície persiste, sua altura interpola entre as dimensões medidas e o conteúdo recebido entra suavemente. Espera prolongada é uma decisão explícita do consumidor; streaming permanece omitido. O fluxo principal continua imediato e não utiliza o loading.

Todos os efeitos reutilizam os tokens existentes e respeitam movimento reduzido. Não houve alterações no arquivo Figma. Fontes, auditoria, recomendações futuras e evidências atuais: [relatório de acessibilidade e processamento](../conversation-a11y-refinement/README.md).
