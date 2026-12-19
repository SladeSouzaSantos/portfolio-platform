# Tarefas de integração

Este arquivo registra a execução e a retomada das tarefas ativas. O [roadmap](roadmap.md) reúne o escopo, as prioridades e os critérios de cada incremento.

Use um dos estados **Pendente**, **Em andamento**, **Implementado**, **Homologado em TEST**, **Aguardando aprovação**, **Homologado em DEV** ou **Bloqueado**. Ao retomar, confira branches, revisões, diffs e recursos em execução antes de fazer alterações. Atualize o checkpoint após cada subtarefa significativa e vincule evidências públicas sem incluir dados privados.

## I-07 · Ativação de Cursos e Competências em DEV

- **Estado** — Homologado em DEV.
- **Repositórios** — Portfolio Platform `dev@725eaab` e Knowledge Service `pos-ia@d561ac9`.
- **Dependências e aceite** — V10 homologada em TEST, aprovação privada para DEV, restauração verificável, publicação mínima, validação da interface e regressão das integrações existentes.
- **Validações** — Java e BFF conferiram 323 detalhes e 467 relações. O Playwright homologou as duas abas e confirmou os totais e detalhes das cinco áreas ativas após a republicação. Passaram 52 testes Java, 116 testes BFF, TypeScript, ESLint, build, fronteira server-side, inspeção de artefatos e integridade JSON. MCP e manifesto vetorial conferiram em leitura. [Evidências da ativação](evidence/i07-public-learning-dev.md).
- **Bloqueadores e aprovações** — Aprovação da V10, dos valores e da retirada temporária atendida. O próximo recorte aguarda revisão.
- **Último checkpoint** — 130 cursos, 6 trilhas, 106 competências, 87 tecnologias e 467 relações ativos em DEV após republicação. A auditoria confirmou V1–V10 com sucesso, leitura restrita e integridade das 39 tabelas anteriores.
- **Próxima ação** — Revisar os resultados desta homologação antes de definir outro recorte.

- [x] Reconciliar Git, evidências e escopo aprovado.
- [x] Conferir conjunto aprovado, preparar backup e validar restauração.
- [x] Aplicar somente a V10, publicar os valores aprovados e verificar privilégios.
- [x] Habilitar as duas operações em DEV.
- [x] Homologar API, Playwright, retirada e regressões.
- [x] Registrar as evidências de preparação e a próxima tarefa.
- [x] Atualizar o roadmap, os guias e as evidências após a homologação em DEV.

## I-07 · Revisão da ativação e definição do próximo recorte

- **Estado** — Aguardando aprovação.
- **Repositórios** — Portfolio Platform e Knowledge Service.
- **Dependências e aceite** — Concluir a homologação em DEV e obter a revisão do usuário. Registrar o próximo recorte no roadmap com critérios verificáveis.
- **Validações** — Homologação de Cursos e Competências concluída em DEV.
- **Bloqueadores e aprovações** — Revisão do incremento atual.
- **Último checkpoint** — Ativação encerrada e evidências registradas.
- **Próxima ação** — Revisar os resultados e determinar a próxima área com o usuário.

- [ ] Revisar a homologação final de Cursos e Competências.
- [ ] Definir a próxima área sem iniciar sua implementação nesta tarefa.
