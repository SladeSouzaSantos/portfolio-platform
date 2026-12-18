# I-07 · Catálogo persistente DEV do Knowledge Studio

A manutenção usou o Portfolio Platform sobre `dev@b6d844c` e o Knowledge Service de `pos-ia@d57bec0d1f6c067de8b440b090c3bb4b4e8aed14`. O usuário autorizou os 28 pares exatos da lista privada de revisão. O backup, a lista, as credenciais, os certificados e as configurações de recuperação permaneceram fora do Git.

| Controle | Resultado |
|---|---|
| Backup e restauração | Backup custom com SHA-256 e catálogo verificado por `pg_restore --list`. Restauração em PostgreSQL 18.7 descartável, com comparação do conteúdo das 36 tabelas de negócio antes da migração |
| Flyway | Somente a V7 estava pendente. Aplicada primeiro no clone restaurado e depois no persistente. As 36 assinaturas dos dados originais conferiram após a migração e após a publicação, excluindo a coluna nova da comparação. A V7 ficou registrada com sucesso |
| TLS e isolamento | PostgreSQL DEV passou a oferecer TLS na porta existente, sem reinício do container. O papel próprio do Studio conectou por JDBC `verify-full` e SCRAM. O teste sem TLS foi negado para esse papel. As concessões efetivas foram verificadas para leitura da projeção e ausência de escrita nas tabelas de negócio |
| Compatibilidade | No clone e no persistente, a conexão JDBC do usuário legado funcionou após a mudança em `sslmode=prefer` e `sslmode=disable`. As aplicações Java internas de Knowledge, MCP e Portfolio AI estavam paradas no início, portanto o ensaio não inclui uma execução ponta a ponta desses consumidores. Os contêineres persistentes de Knowledge e Vector permaneceram saudáveis |
| Acesso do Studio | Os comandos PowerShell correspondentes às duas tarefas do VS Code iniciaram o leitor e uma cópia do Next.js. A cópia evitou parar o Next original. O cliente HTTPS rejeitou o certificado sem a CA, e o leitor negou HEAD e os caminhos de catálogo interno, administração e snapshot |
| Publicação e Playwright | A rota passou de 0 para 28 e entregou apenas `id` e `name` dos pares exatos autorizados, sem cache. O Playwright verificou primeira página, total e navegação para a página seguinte |
| Retirada | Um registro aprovado foi retirado em transação. A atualização no navegador mostrou 27 projetos e o registro retirado desapareceu. A republicação restaurou o mesmo registro e o total 28. O conjunto final foi conferido contra a lista privada |

O PostgreSQL usa duas recargas na configuração de TLS, primeiro para ativar o transporte e depois para validar e aplicar a regra `hostssl`. No ensaio descartável, uma validação feita cedo demais acionou a recuperação dos arquivos originais e a conexão legada voltou ao estado inicial. A sequência corrigida passou no clone antes da alteração persistente. [Configuração TLS do PostgreSQL](https://www.postgresql.org/docs/18/ssl-tcp.html) · [Regras do HBA](https://www.postgresql.org/docs/18/auth-pg-hba-conf.html).

O `.env.local` foi atualizado somente para a operação pública em DEV. O processo Next.js regular precisa ser reiniciado para carregar a origem e a CA. Os processos de validação e o clone descartável foram encerrados. Os 89 testes offline do BFF passaram. [Inicialização diária e recuperação](../knowledge-studio-persistent-dev.md#iniciar-e-encerrar).
