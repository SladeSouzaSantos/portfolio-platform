# PORTFOLIO AI — Intelligent Career Assistant

Atue como um Senior Product Designer, especialista em UI/UX, Design Systems, Human-AI Interaction e interfaces conversacionais.

Crie uma aplicação web premium chamada **Portfolio AI**, um assistente de inteligência artificial especializado em apresentar a trajetória profissional, acadêmica e técnica de Pedro Santos a recrutadores, gestores de tecnologia e potenciais contratantes.

## 1. Contexto do produto

O sistema possui um backend desenvolvido com:

- Java e Quarkus;
- LangChain4j;
- RAG (Retrieval-Augmented Generation);
- PostgreSQL e PGVector;
- MCP (Model Context Protocol);
- Tool Calling;
- Memória conversacional;
- Input e Output Guardrails.

O assistente responde a perguntas utilizando uma base de conhecimento profissional e acadêmica, sem inventar informações.

A interface deve transmitir credibilidade, inteligência, competência técnica e profissionalismo.

## 2. Público-alvo

- Recrutadores de tecnologia;
- Talent Acquisition;
- Tech Leads;
- Engineering Managers;
- Gestores de contratação;
- Empresas interessadas em conhecer o profissional.

## 3. Experiência principal

Crie uma interface de conversação moderna, inspirada na usabilidade de ChatGPT, Claude e Perplexity, mas com identidade visual própria.

A página inicial deve apresentar:

- Identificação do profissional;
- Breve apresentação profissional;
- Campo principal para interação com a IA;
- Perguntas sugeridas organizadas por categoria;
- Links para GitHub, LinkedIn e portfólio;
- Indicação clara de que as respostas são geradas por inteligência artificial com base em informações documentadas.

## 4. Categorias de perguntas sugeridas

**Experiência profissional**
- Qual é a experiência de Pedro com Java?
- Em quais empresas ele trabalhou?
- Quais são suas principais competências profissionais?

**Projetos e arquitetura**
- Quais projetos utilizam Spring Boot?
- Explique a arquitetura do Florinda Eats.
- Quais projetos envolvem inteligência artificial?

**Formação acadêmica**
- Quais são suas formações acadêmicas?
- Quais especializações estão em andamento?
- Quais cursos foram concluídos?

**Adequação profissional**
- Qual é o perfil técnico de Pedro?
- Quais conhecimentos possui em desenvolvimento backend?
- Como sua experiência se relaciona com uma vaga Java?

## 5. Interface conversacional

Inclua:

- Histórico de conversas;
- Criação de novas conversas;
- Mensagens do usuário e do assistente visualmente diferenciadas;
- Renderização de Markdown;
- Tabelas, listas e blocos de código;
- Cards de projetos e experiências;
- Links e referências quando disponibilizados pelo backend;
- Opção para copiar respostas;
- Campo de mensagem expansível;
- Indicadores de carregamento;
- Feedback visual de erros e indisponibilidade;
- Estados vazios e sugestões contextuais.

As respostas podem levar algum tempo para serem processadas. Desenvolva uma experiência de espera elegante e informativa, sem simular etapas internas que não sejam fornecidas pelo backend.

## 6. Direção visual

- Estética premium, minimalista e tecnológica;
- Hierarquia tipográfica sofisticada;
- Espaçamento generoso;
- Tipografia Inter ou Geist;
- Paleta predominantemente neutra com acentos em índigo ou violeta;
- Light Mode e Dark Mode;
- Microinterações fluidas;
- Animações discretas;
- Interface responsiva para desktop, tablet e smartphone.

Evite excesso de gradientes, efeitos neon, glassmorphism exagerado e aparência genérica de template SaaS.

## 7. Segurança e privacidade

- Não expor credenciais, prompts internos ou documentos privados.
- Não exibir raciocínio interno do modelo.
- Não permitir acesso às ferramentas administrativas.
- Diferenciar fatos documentados de informações não confirmadas.
- Não criar referências fictícias.
- Prever isolamento entre sessões de usuários.

## 8. Entregáveis

Desenvolva:

- User Flow;
- Arquitetura de informação;
- Design System;
- Wireframes;
- Telas de alta fidelidade;
- Componentes reutilizáveis;
- Protótipo navegável;
- Estados de loading, empty, error e success;
- Versões desktop e mobile.

Caso a ferramenta permita gerar código, utilize preferencialmente React, Next.js, TypeScript, Tailwind CSS e componentes acessíveis.

Toda a interface deve estar em português do Brasil.

Utilize dados demonstrativos claramente identificados durante a prototipação. Não invente funcionalidades ou contratos de API como se já estivessem implementados.

O resultado deve parecer um produto profissional pronto para apresentação a recrutadores, e não apenas um chatbot experimental.