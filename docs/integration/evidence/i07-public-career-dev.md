# I-07 · Ativação de Experiências e Formação em DEV

A manutenção usou o Portfolio Platform `dev@04cfb25` e o Knowledge Service `pos-ia@a49cf94`. A publicação incluiu 4 experiências, 9 formações e 1 relação aprovada com um projeto. A lista de aprovação, o backup e as cópias de configuração estão em diretórios privados ignorados pelo Git.

| Verificação | Resultado |
| --- | --- |
| Backup e Flyway | O backup custom foi restaurado em PostgreSQL 18.7 descartável, sem rede. As assinaturas das 37 tabelas existentes coincidiram entre o original e o clone e após a publicação. O Flyway aplicou e validou apenas a V9. |
| Privilégios | A única concessão nova foi `SELECT` sobre as duas views públicas ao papel `knowledge_studio_reader`. O pool usou TLS e manteve a negação de leitura nas tabelas de aprovação e origem e de escrita nas views. A sonda HTTPS também rejeitou a conexão sem a CA. |
| Contratos públicos | Java e BFF conferiram cada detalhe com a lista aprovada. Paginação, totais, busca, filtros combinados, relação aprovada, `no-store` e ausência de registro foram verificados. |
| Interface | Playwright conferiu as 4 experiências, as duas páginas das 9 formações, busca, filtros, ordenação, responsabilidades, previsão de conclusão, competências associadas, retorno de foco e abertura do projeto relacionado. A interface foi exercitada em desktop claro e mobile escuro. |
| Regressões | Os 28 projetos e seus detalhes passaram pela verificação do BFF. O MCP descobriu 17 Tools e executou `listProjects` em leitura. Com o certificado do Portfolio AI, o snapshot obtido do Knowledge coincidiu com o manifesto vetorial ativo em hash, documentos e pipeline, com 392 documentos e 545 chunks. A verificação usou somente leitura, sem inferência, reindexação ou geração de embeddings. As 14 negativas de autorização preexistentes e os 111 testes BFF passaram. |

O Knowledge original segue em HTTPS na 8084. A propriedade local `%consolidated.knowledge.public-career.enabled=true` habilita as duas leituras. No Next, `BFF_KNOWLEDGE_PUBLIC_CAREER_DEV_ENABLED=true` habilita as abas em DEV, com `BFF_INTEGRATION_ENABLED=false`. Para suspender a exposição, desligar primeiro o opt-in do BFF e depois o opt-in do Knowledge, conservando a V9 e a projeção revisada. [Ensaio de segurança e retirada com dados sintéticos](i07-public-career-test.md)
