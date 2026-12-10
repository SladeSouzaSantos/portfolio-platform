# Briefing global de design — Portfolio Platform

**Módulo 02 — Design System e Design Tokens**
**Status:** proposta de design para revisão; não é implementação de identidade visual, temas ou tokens.

## Responsabilidade e origem

Este documento é a fonte única das decisões visuais compartilhadas pelo Portfolio Platform. A base foi extraída da seção “Base visual compartilhada — Portfolio Platform”, confirmada como textualmente idêntica nos três briefings de design. Seus valores foram preservados. Os complementos de ação neutra e foco abaixo vêm das definições da Home nesta etapa.

A plataforma é um monólito modular React/Next.js/TypeScript com Tailwind CSS. A Home apresenta o ecossistema; não é um quarto backend ou produto funcional. Os três produtos compartilham tokens semânticos, componentes, tipografia, iconografia e acessibilidade, mantendo suas marcas locais.

## Identidade visual global

A identidade deve transmitir modernidade, credibilidade, excelência técnica, inovação e organização. Deve ser premium, sóbria, minimalista, tecnológica e profissional. Evitar gradientes excessivos, neon, glassmorphism exagerado e ornamentação que prejudique a leitura ou a navegação.

## Paleta neutra e feedback semântico

| Papel | Light | Dark |
|---|---|---|
| Fundo | #F8FAFC | #0F172A |
| Superfície | #FFFFFF | #1E293B |
| Texto principal | #0F172A | #F8FAFC |
| Texto secundário | #475569 | #CBD5E1 |
| Borda decorativa | #CBD5E1 | #334155 |
| Borda de controle | #64748B | #94A3B8 |
| Ação global neutra | #334155 | #CBD5E1 |
| Texto sobre ação global | #FFFFFF | #0F172A |
| Sucesso | #166534 | #86EFAC |
| Erro | #B91C1C | #FCA5A5 |
| Alerta | #92400E | #FCD34D |
| Informação | #1D4ED8 | #93C5FD |

Complementos neutros definidos para a Home e o layout compartilhado:

| Papel | Light | Dark |
|---|---|---|
| Hover da ação global neutra | #1E293B | #E2E8F0 |
| Foco global | #334155 | #CBD5E1 |

Usar as cores de estado como texto/ícone sobre superfícies neutras. Se houver fundos de estado, validar o par foreground/background. Cor de marca não substitui cor semântica. Estados não devem depender apenas de cor; usar títulos, rótulos, ícones e texto. O estado real determina a apresentação; não inferir severidade por substrings das chaves de mensagens. Um resultado desconhecido não deve receber aparência de sucesso.

## Tipografia, escala, pesos e alturas de linha

Geist para títulos e texto; Geist Mono para código, JSON, IDs e hashes. Fallbacks: system-ui/sans-serif e ui-monospace/monospace. A proposta não comprova instalação ou carregamento dessas fontes na aplicação.

Escala em rem, considerando 16px como referência de conversão, sem impedir o ajuste de fonte do navegador:

| Referência | Tamanho |
|---|---|
| 12px | 0.75rem |
| 14px | 0.875rem |
| 16px | 1rem |
| 18px | 1.125rem |
| 20px | 1.25rem |
| 24px | 1.5rem |
| 32px | 2rem |
| 40px | 2.5rem |

Pesos: 400, 500, 600 e 700. Corpo: 16px de referência; textos auxiliares: 14px; 12px reservado a metadados não essenciais. Entrelinha do corpo: 1,5; títulos: 1,2–1,3. Os briefings individuais preservam sua hierarquia e densidade específicas.

## Espaçamento, bordas, raios e elevações

Base de espaçamento: 4px. Escala: 4, 8, 12, 16, 24, 32, 48 e 64px, com representação futura em rem. Preservar a unidade de espaçamento do Tailwind, sem substituir sua escala por outra incompatível.

Raios: 4, 8, 12 e 16px, além de pill. Separar borda decorativa de borda necessária à identificação de controles. As cores constam na paleta global. Espessuras de borda, valor numérico de pill e níveis de elevação não foram fixados nos briefings; não tratá-los como decisões já aprovadas.

Sombras discretas, sobretudo em overlays. A escala numérica de sombras permanece por detalhar, sem estabelecer níveis diferentes por produto.

## Iconografia e estados interativos

Ícones lineares consistentes, com rótulos acessíveis. Nenhuma biblioteca de ícones é selecionada ou instalada nesta tarefa.

Prever default, hover, focus, active, selected e disabled sem depender exclusivamente da cor. Compartilhar os papéis semânticos de loading, empty, success, error, warning e info. A paleta define base, marca, feedback, bordas e foco; valores complementares de estados não especificados deverão ser identificados como propostas na futura geração, sem alterar valores existentes. O CSS não substitui rótulos, semântica ou regras de autorização.

## Animações e transições

Transições de 120–200ms. Movimento discreto e não indispensável à compreensão. Respeitar `prefers-reduced-motion`, reduzindo movimento não essencial sem remover foco nem feedback. Easing e detalhes de animação não foram quantificados; não apresentar esses complementos como implementados.

## Responsividade e acessibilidade

Adaptar a desktop, tablet e dispositivos móveis, preservando leitura, zoom e acesso às ações. Não definir breakpoints diferentes por módulo; valores específicos de breakpoint não foram fixados nesses briefings.

Alvo WCAG 2.2 AA: contraste de texto normal de pelo menos 4,5:1; texto grande e componentes/indicadores visuais essenciais, conforme critérios aplicáveis, de pelo menos 3:1. Verificar pares de cores nos dois temas, inclusive ação principal e hover. Não confundir borda decorativa com limite necessário à identificação de controle.

Prever foco visível, navegação por teclado, hierarquia semântica, links descritivos, zoom e movimento reduzido. Controle interativo preferencialmente com 44px de área de toque; densidade desktop pode variar, respeitando os critérios aplicáveis da WCAG 2.2. Não declarar conformidade integral sem testar a interface.

## Temas e escopo das identidades

A base light deve funcionar sem atributo de tema. O tema global será indicado por `data-theme` no elemento `html`, com valores light/dark. A preferência do sistema poderá ser resolvida pela aplicação em etapa posterior; sugestões iniciais dos módulos não sobrepõem uma preferência explícita nem criam modos dark independentes.

Home, Header, Navigation, Sidebar e Footer compartilhados utilizam a identidade neutra global. Não aplicar a marca de um produto a todo o layout.

| Produto | Escopo de marca previsto | Fonte específica |
|---|---|---|
| Portfolio AI | `[data-module="portfolio-ai"]` | [Briefing de design](../portfolio-ai/docs/design-briefing-portfolio-ai.md) |
| MCP Portfolio Server | `[data-module="mcp-console"]` | [Briefing de design](../mcp-portfolio-server/docs/design-briefing-mcp-console.md) |
| Portfolio Knowledge Service | `[data-module="knowledge-studio"]` | [Briefing de design](../portfolio-knowledge-service/docs/design-briefing-knowledge-studio.md) |

Preservar esses identificadores mesmo quando diferem dos nomes de diretórios e rotas. Os wrappers das features e as representações dos produtos na Home poderão receber o escopo correspondente em integração futura. Aplicar somente overrides de marca; feedback semântico e fundamentos continuam globais. Portais precisarão preservar o escopo da feature quando forem implementados.

## CSS Custom Properties e integração prevista com Tailwind CSS v4

O [Design Tokens Generator compartilhado](../instructions/system/06-design-tokens-generator.md) deverá produzir futuramente uma única folha de estilos. Usar propriedades de runtime com prefixo `--ds-` e nomes semânticos, como background, foreground, surface, primary, primary-foreground, primary-hover, border, control-border e focus-ring. Não duplicar os tokens globais em folhas independentes por produto.

A geração prevista define os valores globais light em `:root`, dark em `html[data-theme="dark"]` e marcas nos wrappers `data-module`; os overrides dark de marca combinam os dois escopos. Manter `color-scheme` coerente. O arquivo futuro será consumido por um único entrypoint de estilos, sem substituir automaticamente o CSS global atual.

Mapear os tokens de runtime para namespaces válidos do Tailwind por `@theme inline` no nível superior. Alinhar a variante dark ao atributo por `@custom-variant`, evitando uma segunda fonte de tema baseada exclusivamente na preferência do sistema. Preservar os utilitários e namespaces existentes, sem sintaxe de configuração v3 ou autorreferências.

O [package.json](../../../package.json) e o pacote instalado registram Tailwind CSS 4.3.3. A inspeção local confirmou o parser de `@theme`/`inline` e `@custom-variant`, além do espaçamento padrão de 0.25rem. A documentação oficial de [theme variables](https://tailwindcss.com/docs/theme) e [dark mode](https://tailwindcss.com/docs/dark-mode) descreve essa estratégia v4. O Context7 não possui índice específico de 4.3.3 e retornou a documentação atual; a checagem local complementa essa limitação. Isso valida a estratégia documental, não um CSS gerado ou um build de integração, que não foram executados nesta tarefa.

## Textos, rastreabilidade e revisão

Os catálogos de cada módulo permanecem referências de UX Writing. O [catálogo da aplicação](../../../src/utils/pt-BR.json) preserva a terminologia atual da Home. Não gerar, mesclar ou reescrever mensagens ao produzir tokens. Funcionalidades condicionais e propostas visuais não devem ser apresentadas como implementadas.

Não foram encontradas divergências entre as três bases visuais do Módulo 02. Há diferenças históricas de fase: o [briefing de discovery do console](../mcp-portfolio-server/docs/briefing.md) propõe Inter/JetBrains Mono, enquanto os três briefings de design propõem Geist/Geist Mono; os demais briefings de discovery admitem Inter ou Geist. Preservar essas fontes históricas. A unificação tipográfica permanece proposta do Módulo 02 para revisão humana, sem mudar requisitos nem afirmar carregamento de fontes.

Se surgir conflito material entre fontes de design, registrar origem, valores e impacto para revisão; não escolher silenciosamente uma versão. Valores numéricos ausentes, contraste final, responsividade e integração dos escopos ainda exigem validação nas próximas etapas. A [Home](../portfolio-platform/docs/design-briefing-home.md) e os briefings individuais especializam este documento sem redefinir a base global.
