# I-07 · Experiências e Formação do visitante

O ensaio partiu de `c5fee39` no Portfolio Platform e `85b8409` no Knowledge Service, com as alterações deste recorte. O Next.js e o Knowledge consolidado usaram portas efêmeras. PostgreSQL 18.7 descartável, catálogo sintético e certificados temporários forneceram HTTPS e JDBC com validação de identidade.

| Verificação | Resultado |
| --- | --- |
| Migration e privilégios | Flyway aplicou a V9 em TEST. As duas tabelas de aprovação começaram vazias. Com as fixtures, o leitor conseguiu selecionar nas duas views via TLS e teve negadas a leitura das tabelas de origem e aprovação e a escrita. |
| Contratos públicos | A [sonda HTTPS](../../../tests/integration/knowledge-public-career.mjs) cobriu os dois catálogos sintéticos, com seis registros publicados por área, filtros, busca sem acentos, totais e limites. Registros retirados e sem aprovação devolveram 404. A projeção omitiu caminhos, emissores e metadados internos. |
| Semântica e relações | O status em andamento foi preservado mesmo com uma data de conclusão interna na fixture. A previsão foi exibida no campo próprio. A experiência retornou apenas o projeto publicado cuja associação havia sido aprovada, e a formação manteve somente competências associadas e aprovadas. |
| Interface | Playwright percorreu tabelas, busca, filtros, ordenação, estados vazio e de erro, recuperação por atualização, paginação e detalhes em desktop claro e mobile escuro. A associação aprovada abriu o detalhe de Projetos e o foco retornou à linha ao fechar o inspetor. |
| Retirada | Retirar um registro sintético por área reduziu cada total de seis para cinco, eliminou a segunda página e fez o detalhe devolver 404 sem cache no Java e no BFF. Retirar o projeto sintético publicado também removeu sua associação do inspetor de Experiências. |
| Regressões | 52 testes Java e 111 testes BFF passaram. TypeScript, ESLint em `src` e `tests`, build Next, barreira server-side, inspeção de artefatos públicos e sonda HTTPS dos contratos v1/v2 de Projetos passaram. |

DEV continua servindo os 28 projetos publicados. A V9, os privilégios sobre as novas views e os opt-ins de Experiências e Formação ficam para uma janela aprovada. A lista de revisão com 4 experiências e 9 formações foi extraída em modo somente leitura e permanece em diretório privado ignorado pelo Git.
