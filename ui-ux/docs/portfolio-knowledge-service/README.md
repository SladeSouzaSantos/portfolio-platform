# Portfolio Knowledge Studio — Knowledge Management Platform

> **Etapas:** Módulo 01 — Discovery & Refinement; início do Módulo 02 — Design System e Design Tokens | **Disciplina:** Ferramentas de IA para UX e UI | **Status:** discovery documentado e proposta de design; sem integração de negócio.

## 1. Visão geral

Interface de consulta pública e gerenciamento administrativo autenticado do catálogo estruturado de conhecimento profissional, acadêmico e técnico utilizado por agentes de IA. Visitantes consultam somente o recorte público; manutenção e consulta administrativa dependem de autorização efetiva no backend. A [política de acesso e seus fluxos](docs/access-policy.md), atualizada em 13/12/2026, distingue a experiência demonstrativa da futura integração real.

Projeto acadêmico da pós-graduação em Engenharia de IA Aplicada. O processo utiliza o **ChatGPT (plano Plus)** como ferramenta de engenharia de prompts, substituindo o Google AI Studio/Gemini utilizado nas aulas. A geração de artefatos é conduzida de forma interativa, com revisão humana; não existe um pipeline automatizado de chamadas à API de LLM nesta etapa.

**Público-alvo:** Visitantes do catálogo público, administradores do catálogo, gestores da base de conhecimento, engenheiros de IA e desenvolvedores.

**Backend de referência:** `portfolio-knowledge-service`, branch `pos-ia`, sem incorporar a camada de avaliação RAGAS. Tecnologias de referência: Java, Quarkus, REST API, PostgreSQL, Hibernate ORM, Flyway, catálogo estruturado e snapshots destinados à sincronização do conhecimento.

Este diretório contém documentação de discovery, prompts e recursos de localização. Não representa uma aplicação web executável nem comprova a disponibilidade de todos os contratos de integração propostos.

## 2. Escopo funcional proposto

- Dashboard com indicadores do catálogo, escopo e unidades de agregação.
- Listagem e detalhes de projetos, experiências, formação, cursos, competências e tecnologias.
- Fontes, evidências, relacionamentos e restrições de visibilidade.
- Cadastro, edição, revisão, exclusão e controle de concorrência, condicionados aos contratos autorizados.
- Documentos, snapshots, integridade, propagação para consumidores MCP/RAG e auditoria, conforme suporte real.

### Regras críticas de segurança e negócio

- Proteger registros, fontes e relacionamentos privados no servidor; não confiar na ocultação de campos no cliente.
- Preservar categorias, níveis de evidência, estados acadêmicos, IDs e regras de agregação; não confundir ausência de informação com zero.
- Não sobrescrever edições concorrentes nem repetir mutações de resultado incerto sem verificar o estado real.
- Distinguir salvamento no catálogo, geração de snapshot, ingestão e propagação confirmada. Revogação de acesso exige política efetiva nos consumidores.
- CRUD, auditoria, publicação e sincronização manual permanecem propostas condicionais enquanto os respectivos contratos não forem confirmados.

## 3. Stack e ferramentas

| Tecnologia ou prática | Utilização |
|---|---|
| ChatGPT / LLM | Refinamento de requisitos, engenharia de fluxo e UX Writing |
| Engenharia de Prompt | Separação de papel, objetivo, regras, contexto e formato de saída |
| Markdown | Briefing, requisitos, instruções e documentação |
| Mermaid.js | Fluxos top-down, decisões, estados de interface e caminhos de erro |
| JSON / i18n | Catálogo de mensagens estruturadas em português do Brasil |
| Git / GitHub | Versionamento, diffs, revisão e rastreabilidade dos artefatos |
| Data Sanitization / LGPD | Conceito estudado, com aplicação prática futura a dados reais autorizados |

React, Next.js, TypeScript e Tailwind CSS estão configurados na aplicação Portfolio Platform, conforme o [package.json](../../../package.json). Este diretório contém artefatos documentais; reproduzir os prompts não exige iniciar a aplicação nem os backends. A implementação visual e a integração de negócio permanecem etapas posteriores.

## 4. Estrutura do projeto

```text
portfolio-knowledge-service/
├── README.md
├── docs/
│   ├── briefing.md
│   ├── requirements_portfolio-knowledge-service.md
│   └── design-briefing-knowledge-studio.md
├── instructions/
│   ├── system/
│   │   └── 03-system-instructions-ux-writing-portfolio-knowledge-service.md
│   └── user/
│       └── 04-ux-writer.md
└── utils/
    └── pt-BR.json
```

| Artefato | Responsabilidade |
|---|---|
| [`docs/briefing.md`](docs/briefing.md) | Requisitos de entrada, objetivos, público-alvo e contexto do produto; atua como User Message inicial. |
| [`01-system-instructions-refinement.md`](../instructions/system/01-system-instructions-refinement.md) | Papel de arquiteto de software e especialista em UX; regras para análise de riscos, edge cases, estados e conflitos. |
| [`02-mermaid-create.md`](../instructions/user/02-mermaid-create.md) | Comando de engenharia de fluxo para converter requisitos refinados em diagrama Mermaid. |
| [`docs/requirements_portfolio-knowledge-service.md`](docs/requirements_portfolio-knowledge-service.md) | Resultado consolidado do refinamento e código Mermaid do fluxo. |
| [`03-system-instructions-ux-writing-portfolio-knowledge-service.md`](instructions/system/03-system-instructions-ux-writing-portfolio-knowledge-service.md) | Style Guide especializado de UX Writing e contrato de saída JSON. |
| [`04-ux-writer.md`](instructions/user/04-ux-writer.md) | Tarefa de extração de mensagens a partir dos requisitos e estados de interface. |
| [`05-readme-generator.md`](../instructions/user/05-readme-generator.md) | Prompt reutilizável de geração e atualização do README, com base na árvore e nos artefatos do projeto. |
| [`utils/pt-BR.json`](utils/pt-BR.json) | Catálogo de microcopy para integração futura ao front-end. |
| [`docs/design-briefing-knowledge-studio.md`](docs/design-briefing-knowledge-studio.md) | Proposta específica de design do Módulo 02; marca, densidade, estados e rastreabilidade. |
| [Briefing global](../design-system/design-briefing-global.md) | Fonte única da base visual compartilhada. |
| [06-design-tokens-generator.md](../instructions/system/06-design-tokens-generator.md) | Geração futura de uma única folha de tokens para a plataforma e os três produtos. |

Os prompts 01, 02, 05 e 06 são compartilhados e residem em `../instructions/`; somente os prompts específicos 03 e 04 permanecem neste produto. A numeração registra a sequência de atividades da disciplina, não versões semânticas. Consulte o [índice central](../README.md), o [Design System global](../design-system/README.md) e o [briefing da Home](../portfolio-platform/docs/design-briefing-home.md).

**Rastreabilidade histórica:** este diretório se chamava `portfolio_knowledge_service-gestão_da_base_de_conhecimento`. Os campos de entrada/instrução e comentários de fonte nos requisitos e diagramas registram caminhos e nomes usados durante a aula, incluindo `requirements/01-requirements.md`, `ui-ux/instructions/01-system-instructions-refinement.md` e `01-refinement-*.md`. São referências históricas, não destinos atuais. Os requisitos, diagramas e catálogos foram movidos sem reescrita.

## 5. Arquitetura do pipeline de discovery

```mermaid
graph TD
    B[Briefing do produto] --> R[01 - Refinamento de requisitos]
    S1[System Message de refinamento] --> R
    R --> D[Requisitos refinados e edge cases]
    D --> F[02 - Engenharia de fluxo]
    U2[User Message Mermaid] --> F
    F --> M[Diagrama Mermaid]
    D --> W[04 - Extração de mensagens UX]
    M --> W
    S3[03 - System Message UX Writing] --> W
    U4[User Message UX Writer] --> W
    W --> J[Catálogo pt-BR.json]
    J --> V{Validação estrutural e revisão humana}
    V -- Ajustes necessários --> W
    V -- Aprovado --> G[05 - Gerar ou atualizar README]
    U5[User Message README Generator] --> G
    B --> G
    M --> G
    G --> Q{Revisão da documentação}
    Q -- Ajustes necessários --> G
    Q -- Aprovado --> A[Artefatos versionados]
    A -. Integração futura .-> UI[Front-end]
```

1. O briefing alimenta o refinamento de requisitos sob as instruções do arquiteto de software.
2. O resultado organiza `analise_de_risco`, `mapeamento_de_estados`, `cenarios_ocultos` e `regras_de_negocio_conflitantes`.
3. O comando Mermaid usa os requisitos refinados para mapear o caminho feliz, caminhos infelizes e estados de UI. O diagrama é incorporado ao documento de requisitos.
4. O UX Writer especializado recebe o contexto consolidado e extrai mensagens de validação, erro, sucesso, loading, empty e warning.
5. A saída JSON é validada e revisada antes de ser versionada e futuramente consumida pela camada de apresentação.

6. O gerador de README utiliza a árvore atual e os artefatos revisados para documentar o pipeline; a documentação é conferida antes do versionamento.

## 6. Como reproduzir os artefatos

### Pré-requisitos

- Acesso ao ChatGPT ou outro motor de LLM que aceite instruções e contexto em texto.
- Editor Markdown e visualizador Mermaid compatível (por exemplo, GitHub ou extensão no VS Code).
- Git para versionamento, se o diretório estiver em um repositório.
- Opcionalmente, Python 3 para executar a validação local do JSON.

### Obter o projeto

Se o projeto for publicado em Git, clone a URL real do repositório e entre no diretório correspondente:

```bash
git clone <URL_DO_REPOSITORIO_FRONT_END>
```

A URL acima é um placeholder; não há URL remota de front-end confirmada neste documento. Para trabalhar localmente, basta abrir a pasta `portfolio-knowledge-service` existente. Não é necessário iniciar o backend para reproduzir o discovery.

### Passo 1 — Refinamento

Abra uma conversa específica para o produto. Envie `../instructions/system/01-system-instructions-refinement.md` como instrução de trabalho e, em seguida, o conteúdo de `docs/briefing.md` como entrada. Solicite a saída Markdown nas quatro categorias estabelecidas no prompt. Revise o resultado antes de atualizar `docs/requirements_portfolio-knowledge-service.md`.

### Passo 2 — Engenharia de fluxo

Forneça os requisitos refinados como contexto e execute `../instructions/user/02-mermaid-create.md`. Valide o bloco `mermaid` com orientação `graph TD`, decisões, estados de erro e sucesso, loading e empty states. Incorpore o código ao documento de requisitos após conferir os fluxos; não substitua o refinamento anterior pelo diagrama.

### Passo 3 — UX Writing

Abra uma conversa dedicada à extração de mensagens (ou substitua as instruções de trabalho anteriores). Envie `instructions/system/03-system-instructions-ux-writing-portfolio-knowledge-service.md` e depois `instructions/user/04-ux-writer.md`, incluindo `docs/requirements_portfolio-knowledge-service.md` como contexto. Solicite exclusivamente o objeto JSON estrito e salve o resultado revisado em `utils/pt-BR.json`.

No ChatGPT, os arquivos de System Message são fornecidos como instruções de trabalho na conversa; isso não equivale a controlar o papel de sistema nativo de uma API. Em um motor que ofereça campos de sistema e usuário separados, utilize os respectivos papéis. Não há necessidade de adquirir créditos de API para repetir manualmente a atividade na interface do ChatGPT, sujeito aos limites do plano.

### Passo 4 — Validação

A saída deve utilizar chaves semânticas com prefixo `KS_` e conter exclusivamente `title`, `message` e `action_label` em cada registro. O título tem até 40 caracteres e a mensagem até 140 caracteres; `action_label` usa um verbo no imperativo ou é vazio quando não há ação pertinente.

Exemplo do catálogo gerado na atividade:

```json
{
  "KS_SAVE_VERSION_CONFLICT": {
    "title": "Conflito de edição",
    "message": "Este registro foi alterado durante a edição. Consulte a versão atual antes de salvar novamente.",
    "action_label": "Consulte a versão atual"
  }
}
```

Validação sintática local, a partir deste diretório documental (`ui-ux/docs/portfolio-knowledge-service/` na raiz do repositório):

```powershell
python -m json.tool utils/pt-BR.json > $null
```

Além da sintaxe, valide chaves únicas, estrutura, prefixos, limites de caracteres e consistência semântica. Revise a adequação de ações, privacidade e acessibilidade; JSON válido não comprova correção funcional ou factual.

#### Checklist de revisão específico do produto

- Conferir consultas parciais, dados ausentes, contagens únicas e estados de evidência.
- Revisar conflitos de versão, exclusão com dependências e resultado desconhecido de mutações.
- Confirmar a separação entre salvamento, snapshot e sincronização, especialmente em revogação de visibilidade.

### Passo 5 — Geração e atualização do README

Em uma conversa dedicada, envie `../instructions/user/05-readme-generator.md` como User Message, acompanhado da árvore de diretórios atual (`tree /f`), do briefing, dos requisitos refinados, dos prompts e do catálogo `utils/pt-BR.json`. Para atualizar a documentação, inclua também o README existente. O prompt é autocontido: define papel, objetivo, fontes, regras e formato de saída; não exige outro System Message específico.

Revise o Markdown gerado, verificando caminhos relativos, status de implementação e coerência com os artefatos. Salve como `README.md` neste diretório documental (`ui-ux/docs/portfolio-knowledge-service/`), preservando o README da aplicação. Versione o prompt e o README juntos quando a mudança afetar a documentação. Não é necessário regenerar os requisitos ou o catálogo JSON apenas para atualizar o README.

### Passo 6 — Design System e tokens (atividade futura)

O [briefing específico de design](docs/design-briefing-knowledge-studio.md) mantém a marca e as diretrizes deste produto e referencia o [briefing global](../design-system/design-briefing-global.md). Em uma atividade futura, use o [System Message 06 compartilhado](../instructions/system/06-design-tokens-generator.md) com as cinco fontes de design listadas no [Design System global](../design-system/README.md): base global, Home e três produtos. Revise valores, conflitos, escopos e acessibilidade antes de integrar qualquer resultado. A saída prevista é uma única folha CSS; a refatoração documental atual não executa esse prompt nem gera tokens.

## 7. Prompt as Code e integração

- Versionar instruções, entradas e resultados relevantes no Git; revisar mudanças em conjunto quando houver alteração de requisito ou vocabulário.
- Registrar, quando disponível, modelo utilizado, configuração, data e versão/commit dos prompts e entradas. Parâmetros não expostos pelo ChatGPT não devem ser inventados.
- Manter os resultados como artefatos revisáveis; novas gerações podem apresentar diferenças, mesmo com prompts e entradas idênticos.
- Preservar os identificadores semânticos já consumidos por componentes. Alterações de chave, formato ou comportamento requerem revisão de compatibilidade.
- Usar commits pequenos e descritivos, por exemplo `docs(ui-ux): document discovery and refinement pipeline`.

### Integração futura do catálogo

O Knowledge Studio deve consumir endpoints administrativos autorizados do Knowledge Service. O serviço centraliza o catálogo consumido pelo MCP Portfolio Server e pela arquitetura RAG do Portfolio AI. A interface não deve editar diretamente o índice vetorial nem inferir que uma gravação foi propagada aos consumidores.

O arquivo `utils/pt-BR.json` será a fonte de mensagens da interface. Um adaptador deverá mapear os resultados e erros efetivamente observados no backend para as chaves `KS_`, sem confundi-las com códigos HTTP ou identificadores reais da API. O texto do botão não autoriza uma ação: o handler deve depender da capacidade e autorização correspondentes. Quando `action_label` for vazio, não renderize um botão artificial.

O catálogo pode ser importado como recurso estático de i18n. Não é necessário acionar a LLM em tempo de execução para gerar textos de erro já padronizados.

## 8. Status dos módulos da disciplina

| Atividade | Situação |
|---|---|
| Refinamento de requisitos e edge cases | Artefatos produzidos |
| Engenharia de fluxo com Mermaid.js | Diagrama produzido |
| UX Writing e comunicação técnica | Catálogo pt-BR produzido |
| Preparação e sanitização de datasets | Conceito estudado; prática adiada |
| Structured Prompts / Insights Distiller | Conceito estudado; backlog de feedbacks adiado |
| Prompt as Code e integração | Organização documental definida; integração em runtime futura |
| Módulo 02 — briefing de design | Proposta documentada, com base global compartilhada |
| Módulo 02 — Design Tokens | Gerador compartilhado preparado; CSS e integração não gerados |

A geração original do catálogo nesta atividade contém **144 mensagens**. Esta contagem foi verificada no arquivo gerado em aula; se `utils/pt-BR.json` tiver sido alterado localmente, a contagem poderá diferir.

### Evolução futura

Feedback sobre consulta, edição, integridade e classificação de evidências. A sanitização também pode apoiar uma futura ingestão de documentos, sem remover indiscriminadamente dados autorizados e relevantes à finalidade do catálogo. A aplicação do fluxo Data Sanitizer → Insights Distiller → backlog priorizado dependerá de feedbacks reais, política de tratamento de dados e aprovação humana. Não há dataset de usuários, backlog automatizado ou sanitização implementada nesta etapa.

As próximas etapas de design e implementação devem partir dos requisitos revisados e da verificação dos contratos reais do backend na branch `pos-ia`. Não há comandos de build, testes de interface ou deploy a executar nesta fase documental.

## 9. Referência acadêmica

- [Módulo 01 — Estratégia e Design de Produtos AI-First (UNIPDS)](https://github.com/unipds-engenharia-de-ia-aplicada/engenharia-de-software-com-ia-aplicada/tree/main/modulo05-ferramentas-de-IA-para-UI-UX/modulo-01)
- Metodologia adaptada ao ChatGPT, à organização local dos prompts e ao domínio deste produto.
