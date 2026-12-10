# Portfolio AI — exploração editorial no Figma

Referência de 10/12/2026, branch `dev`. **Proposta pendente de aprovação. Não implementada em produção.** Contexto do projeto: Next.js 16.5.1, React 19.3.1, Tailwind CSS 4.3.3 e Yarn 4.19.0.

[Arquivo Figma: Portfolio Platform — UI/UX](https://www.figma.com/design/kzLln3HAAZIpG8fmjRAQUj), criado na equipe **Pedro Santos's team**, plano Starter, após seleção do usuário. Nenhum arquivo anterior foi indicado na conversa ou encontrado nas referências do repositório. Não foi possível pesquisar a listagem de arquivos da conta pelas operações disponíveis; a criação não comprova que não exista outro arquivo homônimo.

## Frames confirmados

| Frame | ID | Dimensão do conteúdo | Referência local |
|---|---|---|---|
| [Portfolio AI / Baseline / Empty](https://www.figma.com/design/kzLln3HAAZIpG8fmjRAQUj?node-id=5-2) | `5:2` | 1440 × 1349 | [Navegador](baseline/empty-full.png), [Figma](baseline/empty-figma.png) |
| [Portfolio AI / Baseline / Success](https://www.figma.com/design/kzLln3HAAZIpG8fmjRAQUj?node-id=7-2) | `7:2` | 1440 × 2324 | [Navegador](baseline/success-full.png), [Figma](baseline/success-figma.png) |
| [Portfolio AI / Premium Concept / Empty](https://www.figma.com/design/kzLln3HAAZIpG8fmjRAQUj?node-id=8-32) | `8:32` | 1440 × 1000 | [Figma](premium-concept/empty-figma.png) |
| [Portfolio AI / Premium Concept / Success](https://www.figma.com/design/kzLln3HAAZIpG8fmjRAQUj?node-id=8-83) | `8:83` | 1440 × 1653 | [Figma](premium-concept/success-figma.png) |

As capturas da aplicação usam viewport **1440 × 1000 CSS px**, Light, sem ampliação. Os PNGs `*-1440x1000.png` registram a primeira dobra em 1440 × 1000; `*-full.png` preservam a página completa com largura de conteúdo de 1425 px, pois o navegador excluiu a barra de rolagem de 15 px na captura integral. Os frames Figma mantêm largura de referência 1440 e altura integral do respectivo conteúdo. Para comparar a primeira dobra sem esticar os PNGs integrais, o [comparador](review.html) usa as capturas de viewport. A proposta Success também exige rolagem para chegar ao composer; não há sobreposição fixa.

## Organização e proveniência

- [references.md](references.md): três referências reais do Awwwards, observações e limites da pesquisa.
- [design-decisions.md](design-decisions.md): diagnóstico, direção artística, Skills e avaliação comparativa.
- [motion-specifications.md](motion-specifications.md): interações propostas e distinção do que foi prototipado.
- [figma-specs.md](figma-specs.md): handoff estrutural, tipográfico e de tokens para a atividade futura 09.
- [figma-manifest.json](figma-manifest.json): propriedades e IDs retornados pelo Figma MCP, com os refinamentos posteriores identificados.
- `baseline/`: screenshots originais do navegador, renders importados, metadados e cópias congeladas do DOM com o CSS original incorporado.
- `premium-concept/`: renders dos dois estados e dos [quatro estados do envio](premium-concept/send-states-figma.png).
- [review.html](review.html) e [preview-server.cjs](preview-server.cjs): visualizador estático local; não são implementação do redesign nem nova rota Next.js.

No arquivo Figma há uma página, quatro frames principais e seis famílias locais de componentes: envio, ação secundária, navegação, aviso de demonstração, sugestão e composer. O envio possui quatro variantes nativas: Default, Hover, Focus e Disabled. As demais famílias são componentes nativos com instâncias; navegação e ação secundária têm propriedade de texto. São 34 variáveis semânticas, 27 primitivas e nove estilos de texto. As coleções usam um único modo cada; **não foi criado modo Dark** ou contornado limite do Starter.

Os frames premium têm texto, frames e instâncias editáveis, sem imagem da interface usada como fundo. A baseline tem camadas editáveis capturadas, sem componentização nativa equivalente à proposta. Não há biblioteca publicada nem Code Connect criado.

## Como revisar

Com Node disponível, na raiz do repositório:

```sh
node ui-ux/prototypes/portfolio-ai/figma/preview-server.cjs
```

Abra `http://127.0.0.1:4318/review.html`. O servidor lê apenas artefatos e as referências autorizadas de tokens/Stitch; não instala pacotes, grava dados nem integra serviços. Encerre com Ctrl+C. Também é possível abrir os PNGs diretamente.

O Code to Canvas foi executado pelo plugin oficial. Para não editar `src/`, foram servidas cópias congeladas do DOM dos dois estados, com o CSS original incorporado. Scripts de hidratação e o portal de depuração do Next.js foram excluídos das cópias; o marcador de desenvolvimento pode aparecer nos PNGs originais, sem integrar a interface do produto no Figma. Uma primeira captura sem estilos foi identificada e removida antes da entrega; as duas capturas finais têm as dimensões originais. A cópia congelada é referência estática: não executa os callbacks React. O script oficial de captura permanece apenas nessas referências isoladas.

**Limitação tipográfica da baseline:** o navegador usa o fallback de sistema, pois `Geist` é declarada nos tokens e não carregada pela aplicação. A importação do Figma substituiu as fontes por Inter/Cousine. Os PNGs originais são a referência fiel da aparência existente; os frames importados não são prova de igualdade tipográfica pixel a pixel. A proposta nativa usa Geist/Geist Mono, conforme o Design System. Nenhuma fonte foi instalada ou adicionada à aplicação.

Os renders do Figma foram obtidos por `download_assets` e salvos pelo navegador após a conexão de download pelo shell falhar. URLs temporárias de assets não foram incluídas nos artefatos. Os PNGs são referências; os frames editáveis continuam sendo a origem do design premium.

## Próxima atividade

Antes de executar [09-figma-to-react.md](../../../docs/instructions/system/09-figma-to-react.md), obter aprovação da composição, revisar a fonte carregada, a adaptação móvel e o alcance das alterações do Header/Footer compartilhados. Preservar os contratos de [portfolio-ai-demo.ts](../../../../src/data/portfolio-ai-demo.ts), o fluxo local e os Server Components. Os rótulos editoriais novos estão inventariados nas especificações, sem alteração do catálogo da aplicação.

Não há redesign React, integração, persistência, autenticação ou streaming nesta entrega. Não houve instalação, commit ou push. Testes com leitor de tela, teclado, zoom e dispositivos reais da futura implementação continuam necessários; o protótipo não comprova conformidade integral com WCAG.

## Validação executada

| Verificação | Resultado |
|---|---|
| Figma | Quatro frames principais confirmados; premium com texto/frames/instâncias editáveis e nenhuma imagem de UI como fundo; fontes Geist/Geist Mono verificadas |
| Componentes e interação | Seis famílias locais, quatro variantes de envio, nove estilos; Nova conversa lida de volta com destino `8:32`, sem delay |
| Referências | Três páginas do Awwwards e seus destinos consultados; limitações descritas em references.md |
| Capturas | Primeira dobra original em 1440 × 1000; imagens completas e renders com dimensões conferidas |
| Contraste | Pares dos tokens calculados para Light e Dark; não equivale a auditoria integral ou teste funcional do conceito |
| Comparador | Imagens carregadas; sem transbordamento em 1440 e 390 px; região rolável com foco de 2 px e offset de 2 px; console sem erros |
| Aplicação existente | Quatro rotas e navegação verificadas; envio vazio, pergunta suportada, cópia real, pergunta sem exemplo, nova conversa e restauração do foco aprovados |
| Next.js DevTools | Sem erros de configuração ou de sessão |
| `yarn tsc --noEmit` | Aprovado |
| `yarn eslint .` | Zero erros; quatro avisos preexistentes em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` |
| `yarn build` | Aprovado; quatro rotas da aplicação continuam estáticas |
| Preservação | 123 arquivos rastreados comparados por SHA-256; somente o índice `ui-ux/prototypes/README.md` foi alterado. Código, tokens, configurações, catálogos, lockfiles, Skills e Stitch preservados |
| Artefatos locais | 21 arquivos novos; 29 links relativos dos cinco documentos conferidos, sem destinos ausentes; JSONs válidos |
| Integridade | `git diff --check` aprovado; checagem de espaços finais nos textos novos sem ocorrências; busca de padrões sensíveis sem achados |

As verificações de fluxo se referem à aplicação React existente. As verificações de 390 px se referem ao comparador de imagens; **não** comprovam um frame móvel ou o redesign responsivo. Não foram executados comandos de implementação da atividade 09. Context7 não estava exposto após a atualização das ferramentas; as operações Figma foram orientadas pelas Skills e referências oficiais locais, sem uso de APIs novas de React/Next.js.

Sugestão de commit: `docs(ui-ux): registra proposta editorial do Portfolio AI no Figma`.

## Registro posterior — implementação autorizada

Em 10/12/2026, o pedido da atividade 09 autorizou expressamente a implementação dos frames Premium Concept `8:32` e `8:83` na rota `/portfolio-ai`. A implementação e suas validações estão no [relatório desta etapa](implementation/README.md). A homologação visual final pelo usuário continua pendente.

Os status, resultados e limitações das seções anteriores descrevem a atividade histórica de prototipação e foram preservados. Baseline, screenshots premium, manifesto, especificações e frames Figma não foram sobrescritos. Light/Dark, responsividade e comportamento React passam a ter evidências próprias em `implementation/`.
