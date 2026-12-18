# I-07 · Preparação da ativação de Cursos e Competências em DEV

As revisões de trabalho são `dev@04d00c7` no Portfolio Platform e `pos-ia@d561ac9` no Knowledge Service. A homologação anterior continua registrada em [evidência de TEST](i07-public-learning-test.md).

| Verificação | Resultado |
| --- | --- |
| Lista privada | A reconciliação somente leitura conferiu 130 cursos concluídos, 6 trilhas, 106 competências, 87 tecnologias e 467 relações. Registros, campos, relações e classificações conferiram com a origem. Os campos de data, certificação e evidência dos cursos permaneceram vazios no ensaio. |
| Backup | O backup custom do Knowledge foi validado com `pg_restore --list` e restaurado em PostgreSQL descartável sem rede. As assinaturas das 39 tabelas existentes conferiram com o original e permaneceram iguais após o ensaio da V10 e da publicação. [Documentação do pg_restore](https://www.postgresql.org/docs/18/app-pgrestore.html) |
| Privilégios | A publicação ensaiada concedeu ao leitor apenas `SELECT` sobre as duas novas views. A leitura das origens e das aprovações e a escrita nas views continuaram negadas. |
| Regressão de DEV | O BFF e o Playwright confirmaram 28 projetos, 4 experiências e 9 formações, com os detalhes disponíveis. O MCP anunciou 17 Tools e `listProjects` leu os 28 projetos. O snapshot do Knowledge entregue à identidade do Portfolio AI conferiu com o manifesto vetorial ativo, que tem 392 documentos e 545 chunks. |
| Validações independentes | 52 testes Java em PostgreSQL descartável com seed sintético, 116 testes BFF, TypeScript, ESLint em `src` e `tests`, fronteira server-side e integridade dos cinco catálogos JSON passaram. O build Next.js e a inspeção de 23 arquivos JavaScript, 6 HTML e 29 RSC passaram. |
| Estado da ativação | A revisão automática bloqueou a escrita persistente e solicitou confirmação direta. O histórico de DEV termina na V9 e as novas operações BFF respondem 404. |

O backup validado, o arquivo revisado e as evidências com dados reais ficam em diretório privado ignorado pelo Git. Caso a V10 seja ativada em uma janela confirmada, o retorno operacional desliga primeiro o opt-in do BFF e depois o opt-in do Knowledge. Essa reversão de configuração conserva as migrations anteriores e a projeção gravada. Uma restauração integral do banco exige decisão própria para evitar apagar alterações legítimas posteriores ao backup.
