# PORTFOLIO KNOWLEDGE SERVICE — Knowledge Management Platform

Atue como um Senior Product Designer e UX Architect especializado em aplicações administrativas, Content Management Systems (CMS), Knowledge Management, Data Governance e visualização de dados.

Crie uma aplicação web premium chamada **Portfolio Knowledge Studio**, com consulta pública e gerenciamento administrativo autenticado de uma base de conhecimento profissional, acadêmica e técnica consumida por agentes de inteligência artificial.

**Política atualizada em 13/12/2026:** visitantes consultam exclusivamente registros, atributos, fontes e relacionamentos públicos, sem Login. Administração, registros privados e mutações exigirão autenticação e autorização efetivas no backend. A implementação atual oferece apenas a apresentação demonstrativa desses estados, sem estabelecer proteção real.

## 1. Contexto do produto

O backend é desenvolvido com:

- Java;
- Quarkus;
- REST API;
- PostgreSQL;
- Hibernate ORM;
- Flyway;
- Catálogo estruturado de conhecimento;
- Relacionamentos entre entidades;
- Evidências documentais;
- Controle de visibilidade;
- Snapshots utilizados na sincronização da base RAG.

A plataforma concentra informações que são consumidas pelo MCP Portfolio Server e pelo Portfolio AI.

## 2. Objetivo

Permitir que visitantes consultem o conhecimento público e que administradores autorizados compreendam, organizem, consultem e mantenham o catálogo conforme suas permissões.

A aplicação deve transmitir organização, confiabilidade, rastreabilidade e controle sobre os dados.

## 3. Público-alvo

- Visitantes interessados nas informações públicas do catálogo;
- Administradores do catálogo;
- Gestores da base de conhecimento;
- Engenheiros de IA;
- Desenvolvedores;
- Responsáveis pela atualização do portfólio profissional.

## 4. Navegação principal

Organize a interface nas seguintes áreas:

**Dashboard**
- Resumo do catálogo;
- Quantidade de projetos;
- Experiências profissionais;
- Formações acadêmicas;
- Cursos concluídos;
- Competências e tecnologias;
- Informações sobre atualização dos dados.

**Projetos**
- Nome e descrição;
- Categoria;
- Tecnologias associadas;
- Arquitetura documentada;
- Visibilidade;
- Repositórios e fontes;
- Evidências e limitações.

**Experiências profissionais**
- Empresa;
- Cargo;
- Período;
- Responsabilidades;
- Tecnologias utilizadas;
- Áreas de atuação;
- Evidências associadas.

**Formação acadêmica**
- Instituição;
- Curso;
- Nível acadêmico;
- Situação;
- Período;
- Componentes curriculares;
- Evidências documentais.

**Cursos e certificações**
- Provedores;
- Cursos;
- Situação;
- Trilhas de aprendizagem;
- Distribuição por área de conhecimento;
- Estatísticas.

**Competências e tecnologias**
- Catálogo de tecnologias;
- Categorias;
- Projetos relacionados;
- Experiências relacionadas;
- Evidências de conhecimento.

**Fontes e evidências**
- Origem das informações;
- Tipo de evidência;
- Nível de verificação;
- Relacionamentos;
- Restrições de visibilidade.

**Documentos e snapshots**
- Documentos disponibilizados à arquitetura RAG;
- Identificação do snapshot;
- Informações de versão;
- Hashes e integridade;
- Informações de atualização.

## 5. Modelo de navegação

Crie uma sidebar administrativa agrupada por domínios de conhecimento.

As telas de listagem devem apresentar:

- Pesquisa;
- Filtros;
- Ordenação;
- Paginação;
- Tabelas responsivas;
- Badges semânticos;
- Seleção de registros;
- Painel de detalhes.

As páginas de detalhes devem organizar informações relacionadas por abas ou seções, evitando sobrecarregar a interface.

## 6. Representação das evidências

A plataforma deve distinguir visualmente:

- Experiência profissional;
- Projeto pessoal;
- Projeto de estudo;
- Formação acadêmica;
- Tecnologia declarada;
- Evidência documental;
- Informação não confirmada.

Crie componentes visuais que permitam compreender a relação entre um conhecimento e suas respectivas evidências.

Não transforme uma associação declarada em uma competência comprovada.

## 7. Fluxos administrativos

A consulta pública preserva pesquisa, filtros, paginação e inspeção no recorte público. Indicadores e relações inversas usam o mesmo escopo; não revelam existência, IDs, nomes ou contagens de registros privados. O Login é solicitado para entrar na administração, sem bloquear a consulta pública.

O cabeçalho interno apresenta Login ao visitante e identificação da sessão/Logout ao administrador. A interface de autenticação contempla identificação, senha, visualização da senha, validação acessível, carregamento, falha de autenticação, indisponibilidade e acesso não autorizado. Expiração e Logout retiram conteúdo administrativo e retomam a consulta pública. Senhas não são persistidas.

Na demonstração, a senha é apenas um campo de apresentação; nenhum valor é aceito como credencial real. O resultado da prévia é escolhido explicitamente. Cadastro, edição, exclusão e outras operações oferecem prévias identificadas, sem mutar o catálogo ou alegar persistência. A futura experiência compartilhada com o MCP deve receber uma sessão e capacidades confirmadas pelo mecanismo autorizado, sem inventar endpoints ou políticas de autenticação.

Projete experiências para:

- Consultar registros;
- Buscar e filtrar informações;
- Inspecionar relacionamentos;
- Consultar fontes;
- Identificar informações incompletas;
- Revisar a visibilidade de registros;
- Acompanhar a integridade da base.

Crie também propostas de telas para cadastro, edição, revisão e exclusão de registros, mas trate essas operações como funcionalidades condicionadas à existência de endpoints autorizados no backend.

## 8. Direção visual

- Estética premium de plataforma administrativa;
- Inspiração em Linear, Notion e sistemas modernos de gestão de conteúdo;
- Paleta neutra com acentos em verde-esmeralda;
- Tipografia Inter ou Geist;
- Light Mode e Dark Mode;
- Tabelas elegantes e legíveis;
- Hierarquia visual sofisticada;
- Espaçamento consistente;
- Cards de indicadores objetivos;
- Animações discretas;
- Interface responsiva.

Evite dashboards genéricos compostos exclusivamente por cards e gráficos decorativos.

## 9. Segurança e governança

- Consulta pública sem Login, limitada ao recorte público retornado pelo servidor;
- Autenticação e autorização administrativa por operação e objeto;
- Distinção entre informações públicas e privadas;
- Proteção de documentos sensíveis;
- Confirmações para operações destrutivas;
- Feedback claro de acesso não autorizado;
- Rastreabilidade quando suportada pelo backend;
- Não expor informações privadas ao Portfolio AI público.

## 10. Entregáveis

Desenvolva:

- Arquitetura de informação;
- User Journeys;
- User Flows;
- Design System;
- Wireframes;
- Dashboard inicial;
- Listagens de entidades;
- Páginas de detalhes;
- Formulários administrativos;
- Componentes de evidências;
- Protótipo navegável;
- Estados de loading, empty, error, success e unauthorized;
- Versões desktop, tablet e mobile.

Caso a ferramenta permita gerar código, utilize React, Next.js, TypeScript, Tailwind CSS, TanStack Table e componentes acessíveis.

A aplicação deve estar integralmente em português do Brasil.

Utilize dados fictícios claramente identificados durante a prototipação. Não simule operações reais ou invente contratos de API existentes.

O resultado deve parecer uma plataforma profissional de gestão de conhecimento preparada para integrar um ecossistema de inteligência artificial.
