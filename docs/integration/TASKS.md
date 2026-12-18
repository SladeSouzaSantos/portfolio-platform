# Tarefas de integração

Este arquivo registra a execução e a retomada das tarefas ativas. O [roadmap](roadmap.md) reúne o escopo, as prioridades e os critérios de cada incremento.

Use um dos estados **Pendente**, **Em andamento**, **Implementado**, **Homologado em TEST**, **Aguardando aprovação**, **Homologado em DEV** ou **Bloqueado**. Ao retomar, confira branches, revisões, diffs e recursos em execução antes de fazer alterações. Atualize o checkpoint após cada subtarefa significativa e vincule evidências públicas sem incluir dados privados.

## I-07 · Ativação de Cursos e Competências em DEV

- **Estado** — Aguardando aprovação.
- **Repositórios** — Portfolio Platform `dev@04d00c7` e Knowledge Service `pos-ia@d561ac9`.
- **Dependências e aceite** — V10 homologada em TEST, aprovação privada para DEV, restauração verificável, publicação mínima, validação da interface e regressão das integrações existentes.
- **Validações** — Lista sem divergências e 39 assinaturas de tabelas conferidas após a restauração. O ensaio retornou 130 cursos, 6 trilhas, 106 competências, 87 tecnologias e 467 relações. Passaram 52 testes Java, 116 testes BFF e o Playwright das três áreas em DEV. MCP e manifesto vetorial conferiram em leitura. [Evidências de preparação](evidence/i07-public-learning-dev.md).
- **Bloqueadores e aprovações** — Backup e ensaio concluídos. A revisão automática bloqueou a escrita persistente e solicitou confirmação direta da ativação em DEV.
- **Último checkpoint** — Restauração e publicação ensaiadas com acesso restrito. Testes independentes e regressão encerrados. DEV confirmado na V9.
- **Próxima ação** — Após a confirmação direta, aplicar somente a V10 no PostgreSQL Knowledge DEV e conferir a projeção e os privilégios.

- [x] Reconciliar Git, evidências e escopo aprovado.
- [x] Conferir conjunto aprovado, preparar backup e validar restauração.
- [ ] Aplicar somente a V10, publicar os valores aprovados e verificar privilégios.
- [ ] Habilitar as duas operações em DEV.
- [ ] Homologar API, Playwright, retirada e regressões.
- [x] Registrar as evidências de preparação e a próxima tarefa.
- [ ] Atualizar as evidências após a homologação das novas abas em DEV.

## I-07 · Revisão da ativação e definição do próximo recorte

- **Estado** — Pendente.
- **Repositórios** — Portfolio Platform e Knowledge Service.
- **Dependências e aceite** — Concluir a homologação em DEV e obter a revisão do usuário. Registrar o próximo recorte no roadmap com critérios verificáveis.
- **Validações** — Aguardam a conclusão da ativação.
- **Bloqueadores e aprovações** — Revisão do incremento atual.
- **Último checkpoint** — Tarefa registrada para continuidade.
- **Próxima ação** — Revisar os resultados e determinar a próxima área com o usuário.

- [ ] Revisar a homologação final de Cursos e Competências.
- [ ] Definir a próxima área sem iniciar sua implementação nesta tarefa.
