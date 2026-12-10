# Direção artística e decisões

**Status: proposta para aprovação, 10/12/2026.** Fontes de verdade: [briefing global](../../../docs/design-system/design-briefing-global.md), [briefing do produto](../../../docs/portfolio-ai/docs/design-briefing-portfolio-ai.md), [requisitos](../../../docs/portfolio-ai/docs/requirements_portfolio-ai.md), [tokens](../../../../src/styles/design-tokens.css) e implementação atual.

## Diagnóstico antes da proposta

| Origem | Achado | Consequência |
|---|---|---|
| Stitch original | Coluna central de 760 px, pergunta em balão, resposta em card e composer sobreposto; paleta e escala próprias | Preservar como referência histórica, sem importar suas configurações |
| Stitch original | Resume Builder, Job Match, Career Plans, avatar e afirmações sobre experiência sem evidência fornecida | Não reproduzir essas funcionalidades, identidade fictícia ou alegações |
| Stitch original | O `catch` da cópia também exibe “Copiado” | Não usar o protótipo como contrato funcional |
| React atual | Conversa local honesta, pergunta exata, feedback de validação e cópia real; sem integração | Preservar esses comportamentos e os dados ilustrativos |
| React atual / baseline | Identificação, aviso, apresentação e composer empilhados na mesma coluna; tarefas principais ficam abaixo da primeira dobra | Reorganizar o contexto e a tarefa em colunas distintas |
| Tokens / execução | Geist/Geist Mono declaradas, sem carregamento de fonte da aplicação | Registrar a diferença entre design desejado e fallback real, sem mudar a produção |
| Importação Figma | Inter/Cousine substituem a tipografia da baseline | Manter PNGs originais como referência fiel e declarar a aproximação dos frames editáveis |

Os requisitos contêm estados condicionais de backend e histórico; a aplicação implementa somente a demonstração local. O conceito não acrescenta espera, fontes verificadas, sessão, histórico ou autenticação.

## Direção: um portfólio para ler e investigar

A composição utiliza uma coluna de identidade e uma coluna editorial. À esquerda ficam o nome do produto, o subtítulo oficial, o público, a descrição e a limitação da demonstração. À direita ficam a sugestão, a pergunta, a resposta e a escrita. O objetivo é permitir investigar o portfólio com a clareza de um documento, sem a aparência de um painel administrativo ou de uma landing page longa.

Em 1440 px, a coluna de conteúdo mantém 768 px. O restante cria uma margem contextual: coluna de 480 px, conteúdo contextual limitado a 384 px e intervalo de 64 px. A identidade ocupa a mesma posição vertical nos dois estados. O estado vazio apresenta título e sugestão de forma direta; no sucesso, a pergunta ganha destaque editorial e a resposta usa títulos, parágrafos e listas, sem um grande card envolvente.

O nome “premium” identifica a hipótese de design. A evolução é sustentada pela mudança de composição, redução de repetição, área de escrita disponível na primeira dobra inicial e distinção estrutural entre autores; não por uma alegação de qualidade certificada.

## Tipografia e superfícies

- Geist 400/500/600 no conteúdo. Geist Mono 400 apenas em metadados curtos não essenciais.
- Identificação e entrada: 40/48 px. Pergunta enviada: 24/28,8 px. Tópicos: 20/26 px. Resposta: 16/24 px. Identificação do recrutador e auxiliares: 14/21 px.
- Sem tracking especial, títulos gigantes, efeitos no texto ou nova escala.
- Índigo restrito a ação, links e identificação do assistente. Header/Footer e navegação continuam neutros.
- Superfície branca no composer e na sugestão. Resposta sobre o fundo neutro, separada por regra e rótulos. Sem gradiente, blur, glassmorphism, fotografia ou sombra adicional.
- Controles com pelo menos 44 px. O estado de foco representa anel de 2 px, afastamento de 2 px e alvo de 184 × 44 dentro de uma extensão de 192 × 52.

Os tokens foram espelhados em variáveis Figma com aliases e sintaxe WEB `var(--ds-...)`; o arquivo CSS não foi alterado. A descoberta de bibliotecas não encontrou os componentes Portfolio AI. Tokens genéricos de Material não foram importados, pois não são a fonte de verdade deste projeto. Foram criadas apenas as famílias locais necessárias aos dois estados.

## Skills: uso e descarte fundamentado

| Skill consultada | Adotado | Descartado / motivo |
|---|---|---|
| [design-taste-frontend-v1](../../../../.agents/skills/design-taste-frontend-v1/SKILL.md) | Assimetria controlada, hierarquia tipográfica, menos cards, ausência de avatar genérico e de textos promocionais vazios | Banimento de índigo, paleta alternativa e tamanhos fora da escala: contradizem o DS. Bento com animação contínua, magnetismo e bibliotecas de motion: fora do escopo e inadequados à leitura |
| [emil-design-eng](../../../../.agents/skills/emil-design-eng/SKILL.md) | Foco previsível, precisão de controles, frequência como critério de motion, feedback local e transições de propriedades específicas | Springs, scale de pressão e blur: desnecessários e sem tokens aprovados correspondentes. Teclado sem animação |
| [transitions-dev](../../../../.agents/skills/transitions-dev/SKILL.md) | Classificar mudanças de texto/estado; preferir o mecanismo mais simples; respeitar movimento reduzido | Instalação de `_root.css`, cópia de snippets, skeleton, streaming, thinking e shake: criariam outra escala ou estados que não existem nesta demonstração |
| [transitions-polish](../../../../.agents/skills/transitions-polish/SKILL.md) | Avaliar intenção antes do número, remover demora artificial e manter continuidade entre estados | Durações de 250–500 ms, bounce e escalas próprias: prevalecem os 120/160/200 ms e a curva existentes. Nenhum comando de edição da produção foi executado |
| Figma use / generate-design / generate-library / add-prototyping | Descoberta antes da construção, variáveis com escopo, componentes nativos, Auto Layout, leitura de propriedades e confirmação da ligação | UI kits incompatíveis, captura achatada e publicação de biblioteca não foram utilizados |

As regras da tarefa e do Design System prevaleceram sobre as recomendações das Skills. Nenhuma Skill ou dependência foi instalada. As instruções da atividade 09 foram lidas somente para orientar o handoff.

## Comparação crítica

| Antes | Proposta | Por quê |
|---|---|---|
| Contexto e tarefa empilhados na mesma coluna | Contexto lateral e tarefa em 768 px | Torna a finalidade e a ação inicial visíveis juntas |
| Balão e card como distinção principal | Rótulos de autor, pergunta em 24 px, resposta em 16 px e separador | Distingue os papéis sem depender exclusivamente de cores |
| Cards em quase todos os agrupamentos | Agrupamentos por espaço e tipografia; superfícies nos controles | Reduz limites visuais que competem com o texto |
| Composer sobreposto no Stitch | Composer no fluxo | Evita encobrir conteúdo e foco; respostas longas continuam roláveis |
| Alegações profissionais fictícias no Stitch | Resposta ilustrativa atual integralmente preservada | A confiança depende de não transformar exemplos em evidência |
| Identidade do produto disputa espaço com a conversa | Área contextual estável nos dois estados | Dá continuidade à navegação e cria uma assinatura de composição |

Preservados: nomes oficiais, três módulos reais, pergunta suportada, quatro seções e ressalvas da resposta, nova conversa, cópia, limites locais e tokens. Melhorias verificáveis: nova organização em duas colunas, composer inicial dentro de 1000 px, tipografia nativa correta, foco visível representado e ausência de imagens achatadas nos frames premium.

Limites: a coluna lateral deixa espaço vazio em respostas longas; isso é uma escolha de leitura, não um local para métricas inventadas. O composer de sucesso fica abaixo da primeira dobra, exigindo rolagem. Tablet/mobile, tema Dark e leitores de tela ainda precisam de validação funcional após a aprovação. Não há avaliação externa de usabilidade ou Awwwards.

## Aprovação e evolução do Design System

Não se propõe alterar cores, escala ou duração dos tokens. O DS existente foi suficiente. A única lacuna operacional é o carregamento efetivo de Geist, que deverá ser decidido na futura implementação, com verificação de licença, assets e performance.

A composição do Header/Footer é uma representação de proposta: aplicar seu espaçamento em componentes compartilhados afetaria os outros módulos. Esse alcance deve ser aprovado antes do Design to Code; nenhuma alteração global está autorizada por estes frames isoladamente.
