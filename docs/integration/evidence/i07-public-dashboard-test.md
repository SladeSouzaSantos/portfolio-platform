# I-07 · Dashboard visitante em TEST

Bases da implementação: Portfolio Platform `dev@8cd319e` e Knowledge Service `pos-ia@1b81e5d`. A homologação usou PostgreSQL 18.7 descartável, Knowledge via HTTPS e Next.js isolado. O resumo usa uma instrução SQL e o datasource público já disponível, sem migration ou tabelas de agregação.

| Elemento original | Integração ou motivo da exclusão |
| --- | --- |
| Cards de projetos, experiências, formação, cursos concluídos, competências e fontes | Mostram contagens de registros publicados. Os cards navegam para a listagem pública quando ela está habilitada. Cursos concluídos abre a listagem com o filtro de situação. |
| Mapa do catálogo | Mantém atalhos para as sete áreas, com contagens públicas. A linha de competências distingue competências de tecnologias. Documentos informa somente metadados publicados. |
| Trilhas, certificações e relações | O resumo Java agrega nomes de trilha visíveis, cursos com título de certificação aprovado e contextos públicos de competências e tecnologias. A relação mantém sua base de declaração, estudo ou uso. |
| Fila de contextualização e lacunas | A fila demonstrativa e os indicadores de completude ficam fora do visitante. Não há regra pública de cobertura ou integridade por registro. |
| Quadro de governança | Revisão global, atualização histórica, snapshots de ingestão, RAG, anexos e referências ausentes ficam fora do contrato público. Contagens privadas da prévia administrativa permanecem separadas. |
| Gráficos e históricos | O Dashboard original não usa séries temporais. A integração conserva cartões e tabela, sem inferir evolução, duração profissional ou proficiência. |

Java e BFF exibiram os mesmos valores que as sete listagens sintéticas. O cenário inicial contou seis projetos, experiências, formações, cursos, fontes e documentos, além de cinco competências e uma tecnologia. Havia cinco cursos concluídos, um curso com título de certificação aprovado, uma trilha e sete relações. Ao retirar um projeto e um curso, os totais de projetos e cursos caíram para cinco, as relações foram de sete para cinco e as fontes de seis para três, conforme as projeções de origem. A republicação restituiu todos os valores iniciais. O Playwright confirmou as duas mudanças ao atualizar o Dashboard.

O papel restrito pôde ler as sete views e permaneceu sem acesso integral às tabelas de origem verificadas. Os DTOs do Dashboard aceitaram apenas contagens coerentes. Métodos fora da allowlist, rotas internas e administrativas e parâmetros adicionais no BFF foram recusados. As respostas reais usaram `no-store`.

O Playwright cobriu desktop de 1440 × 900 e mobile de 390 × 844, nos temas claro e escuro, com os atalhos de cursos concluídos e documentos. O teste revelou uma regra móvel que escondia a coluna de totais do mapa. O ajuste de especificidade preservou os valores visíveis em mobile, sem rolagem horizontal na página.

Com todas as publicações sintéticas retiradas, Java, BFF e Playwright receberam HTTP 200 com zero em todos os indicadores e exibiram o vazio real. Durante a atualização, os totais anteriores ficaram ocultos. A pausa do PostgreSQL descartável produziu HTTP 504 e a mensagem localizada de timeout, sem totais provisórios ou dados demonstrativos. Depois da retomada, a atualização voltou a HTTP 200.

A consulta de conferência em DEV, em modo somente leitura com o papel já existente, retornou 28 projetos, 4 experiências, 9 formações, 130 cursos concluídos, 6 trilhas, 106 competências, 87 tecnologias e 467 relações. Fontes, Documentos e cursos com título de certificação publicado ficaram em zero. As sete áreas anteriormente ativas, as 17 Tools MCP, a leitura `listProjects` e o manifesto vetorial de 392 documentos e 545 chunks foram confirmados.

Passaram 52 testes Java, 124 testes BFF, TypeScript, ESLint em `src`, `tests` e `scripts`, build Next.js, leitura dos cinco catálogos JSON, verificação de fronteira server-only e inspeção dos artefatos públicos. Os processos, a rede e as credenciais descartáveis foram encerrados.

O código Java transferido para `pos-ia` conferiu por hash com o ensaio. A recarga do Quarkus levou cerca de 47 segundos. As sondas seguintes confirmaram as rotas anteriores, o MCP, o snapshot, os bancos saudáveis e HTTP 404 do Dashboard nas fronteiras Java e BFF em DEV. A auditoria encontrou a V12 íntegra e as 44 tabelas anteriores preservadas. A ativação depende de aprovação. [Procedimento de ativação](../knowledge-studio-dev.md#dashboard-visitante).
