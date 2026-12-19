# I-07 · Dashboard visitante e fechamento do Knowledge Studio em DEV

Homologação funcional nas revisões Portfolio Platform `dev@5a8389c` e Knowledge Service `pos-ia@101ade3`. O resumo foi ativado primeiro no Knowledge na 8084 e, após validar HTTPS e o papel de leitura, no BFF. A ativação usou somente os dois opt-ins locais. As configurações anteriores foram preservadas em cópias privadas ignoradas pelo Git. A V12 e as assinaturas das 44 tabelas anteriores conferiram.

| Área visitante | Resultado confirmado em DEV |
| --- | --- |
| Dashboard | HTTP 200 com as 12 contagens públicas. O resumo Java, o BFF e o mapa do catálogo conferiram com as sete listagens. |
| Projetos | 28 projetos publicados. |
| Experiências profissionais | 4 experiências publicadas. |
| Formação acadêmica | 9 formações publicadas. |
| Cursos e certificações | 130 cursos publicados e concluídos, 6 trilhas e zero cursos com título de certificação publicado. |
| Competências e tecnologias | 106 competências, 87 tecnologias e 467 relações com base e destino públicos. |
| Fontes e evidências | HTTP 200 com zero fontes públicas por decisão de privacidade. |
| Documentos e snapshots | HTTP 200 com zero documentos públicos por decisão de privacidade. |

As sondas compararam a paginação e os IDs das sete listagens nas duas fronteiras. A leitura de 323 detalhes públicos confirmou as certificações publicadas e as relações. Os totais acima são evidências do ambiente e não são constantes da implementação.

| Verificação | Resultado |
| --- | --- |
| Privilégios e transporte | O papel existente leu as sete views, sem escrita nelas e sem leitura integral das tabelas de origem verificadas. A sessão observada do leitor usava TLS. O resumo por HTTPS rejeitou a conexão sem a CA. Java e BFF devolveram `no-store`, limitaram métodos e recusaram acessos anônimos às rotas protegidas verificadas. O BFF rejeitou parâmetros adicionais. [Autorização HTTP do Quarkus](https://quarkus.io/guides/security-authorize-web-endpoints-reference) · [TLS no pgJDBC](https://jdbc.postgresql.org/documentation/ssl/). |
| Interface e acessibilidade | Playwright em 1440 × 900 e 390 × 844, nos temas claro e escuro. Os indicadores permaneceram visíveis, sem rolagem horizontal ou dados demonstrativos. Os sete atalhos responderam com a listagem real, o atalho de Cursos aplicou o filtro concluído e o foco chegou ao título por teclado. Em mobile, o retorno ao Dashboard foi conferido com movimento reduzido e estado expandido anunciado no menu. |
| Carregamento e atualização | O navegador reteve brevemente a consulta real durante o ensaio, confirmou o estado ocupado sem números provisórios e liberou a mesma requisição ao BFF. O resultado atualizado respondeu HTTP 200. Retirada, republicação, vazio geral e indisponibilidade permanecem comprovados em [TEST](i07-public-dashboard-test.md), sem alteração de dados persistentes para repeti-los. |
| MCP e Portfolio AI | Foram descobertas 17 Tools e `listProjects` leu 28 projetos. O snapshot lido pela identidade mTLS do Portfolio AI correspondeu ao manifesto ativo de 392 documentos e 545 chunks. A conferência foi somente leitura. |
| Qualidade | 52 testes Java em banco descartável, 124 testes BFF, TypeScript, ESLint em `src`, `tests` e `scripts`, cinco catálogos JSON válidos, build Next.js, fronteira server-only e inspeção dos artefatos públicos. |

Os dois PostgreSQL persistentes permaneceram saudáveis e os processos do Knowledge, MCP, Portfolio AI e Next continuaram ativos. A rotina segue **Portfolio: Iniciar Backends**, seguida de `yarn dev`. A integração das oito áreas do visitante está concluída em DEV. A administração do Studio, o MCP Console, a interface do Portfolio AI e a homologação de PROD seguem os respectivos critérios do roadmap. [Rotina e retorno](../knowledge-studio-persistent-dev.md#dashboard-visitante) · [Roadmap](../roadmap.md).
