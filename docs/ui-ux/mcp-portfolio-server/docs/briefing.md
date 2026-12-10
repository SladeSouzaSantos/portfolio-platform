# MCP PORTFOLIO SERVER — Developer Console

Atue como um Senior Product Designer especializado em Developer Experience (DX), UI/UX para ferramentas de desenvolvimento, APIs, plataformas de observabilidade e aplicações técnicas.

Crie uma aplicação web chamada **MCP Portfolio Console**, destinada à exploração, inspeção e execução controlada das ferramentas disponibilizadas por um servidor Model Context Protocol (MCP).

## 1. Contexto do produto

O backend utiliza:

- Java;
- Quarkus;
- Model Context Protocol;
- Transporte HTTP;
- Integração com Portfolio Knowledge Service;
- Ferramentas estruturadas para consumo por agentes de inteligência artificial.

O MCP Server disponibiliza ferramentas que permitem consultar projetos, experiências profissionais, tecnologias, competências, formações acadêmicas e estatísticas.

## 2. Público-alvo

- Desenvolvedores backend;
- Engenheiros de IA;
- Arquitetos de software;
- Administradores técnicos;
- Desenvolvedores responsáveis pela integração de agentes.

## 3. Objetivo

Criar um console técnico que permita compreender quais ferramentas estão disponíveis, inspecionar seus contratos, preencher parâmetros e visualizar seus resultados.

A experiência deve combinar características de Postman, Swagger UI, MCP Inspector e ferramentas modernas de desenvolvimento.

## 4. Navegação principal

Organize a aplicação nas seguintes áreas:

**Overview**
- Informações do servidor;
- Status da conexão;
- Identificação e versão do servidor;
- Protocolo utilizado;
- Capabilities;
- Quantidade de ferramentas descobertas.

**Tools Explorer**
- Catálogo de ferramentas;
- Busca por nome;
- Filtros por domínio;
- Descrição de cada ferramenta;
- Parâmetros obrigatórios e opcionais;
- Visualização do JSON Schema.

**Playground**
- Seleção de ferramentas;
- Formulários gerados a partir dos schemas;
- Editor JSON;
- Validação de parâmetros;
- Execução controlada de ferramentas;
- Visualização dos resultados.

**Execution History**
- Histórico local de execuções;
- Horário;
- Ferramenta executada;
- Tempo de resposta observado;
- Resultado ou erro.

**Settings**
- Configuração de conexão;
- Preferências visuais;
- Informações sobre ambiente;
- Configurações de acesso.

## 5. Ferramentas representativas

Utilize como exemplos:

- listProjects;
- listSkills;
- findProjectsByTechnology;
- findExperiencesByTechnology;
- getSkillEvidence;
- getExperienceDetails;
- findEducationsByStatus;
- countCompletedCourses;
- getCompletedCourseStatistics;
- calculateExperienceDuration.

A lista definitiva deve ser obtida pela descoberta de ferramentas do servidor MCP, não definida exclusivamente no front-end.

## 6. Playground de ferramentas

Crie uma interface dividida em três áreas:

- Sidebar com ferramentas disponíveis;
- Área central para configuração dos parâmetros;
- Painel lateral ou inferior com o resultado.

Permita alternar entre:

- Formulário estruturado;
- JSON da requisição;
- JSON da resposta;
- Visualização formatada do resultado.

Inclua syntax highlighting, opção de copiar JSON, expansão e recolhimento de objetos e feedback de validação.

## 7. Estados da interface

Represente visualmente:

- Connecting;
- Connected;
- Disconnected;
- Loading;
- Execution Success;
- Empty Result;
- Invalid Parameters;
- Tool Not Found;
- Timeout;
- Server Error.

Diferencie uma consulta válida sem resultados de uma falha na execução da ferramenta.

## 8. Direção visual

- Estética de ferramenta profissional para desenvolvedores;
- Dark Mode como experiência principal;
- Light Mode disponível;
- Paleta grafite com acentos em azul ou ciano;
- Tipografia Inter combinada com JetBrains Mono;
- Sidebar recolhível;
- Painéis redimensionáveis;
- Hierarquia visual precisa;
- Layout compacto sem comprometer a legibilidade;
- Microinterações discretas.

## 9. Segurança

O console deve ser uma aplicação administrativa protegida.

Não exponha credenciais, tokens, informações privadas ou endpoints internos diretamente ao navegador público.

Não permita executar comandos arbitrários.

A execução deve ficar restrita às ferramentas autorizadas pelo servidor.

## 10. Entregáveis

Crie:

- User Flow;
- Arquitetura de informação;
- Design System;
- Dashboard inicial;
- Tools Explorer;
- Playground interativo;
- Histórico de execuções;
- Componentes e estados de interface;
- Protótipo navegável;
- Layout responsivo.

Caso seja possível gerar código, utilize React, Next.js, TypeScript, Tailwind CSS e um editor JSON acessível.

Não apresente métricas de infraestrutura, logs distribuídos ou informações de observabilidade fictícias. Quando não houver suporte do backend, identifique os dados como demonstrativos.

Toda a interface deve estar em português do Brasil, preservando os nomes técnicos originais das ferramentas.