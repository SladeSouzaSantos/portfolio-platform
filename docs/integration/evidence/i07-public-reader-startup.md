# I-07 · Revisão da inicialização do leitor público

O leitor continua usando Knowledge Service `d57bec0d1f6c067de8b440b090c3bb4b4e8aed14`, Quarkus 4.0.1, Netty 4.2.20.Final e pgJDBC 42.7.14. Os dois recursos de autenticação herdavam `true` do perfil DEV durante o empacotamento. O script passou a usar os mesmos valores explícitos de `false` para `quarkus.http.auth.basic` e `quarkus.security.users.embedded.enabled` no build e na execução. `Prepare` empacotou offline em um diretório separado e reutilizou o novo artefato na segunda execução. A execução em paralelo confirmou que as divergências sumiram. A instância existente na porta 8444 permaneceu em execução com o pacote anterior. [Configuração do leitor](../../../infra/dev/knowledge-studio.ps1) · [Autenticação Basic no Quarkus](https://quarkus.io/guides/security-basic-authentication-concept/).

## Alcance do aviso do Netty

A inspeção dos JARs e do bytecode mostrou que a classe de inicialização `io.quarkus.runner.ApplicationImpl`, gerada pelo Quarkus, atribui `NONE` à propriedade `io.netty.handler.ssl.defaultEndpointVerificationAlgorithm`. `SslContext` emite a mensagem informativa ao carregar esse valor. Isso afeta a identificação de hostname por padrão em conexões de **clientes Netty** que dependem desse algoritmo. O log pode aparecer durante a inicialização do TLS de servidor, ao carregar a classe. O BFF valida o certificado no Node e o JDBC valida a CA e o nome do servidor com `verify-full`. A configuração do Netty permaneceu como foi gerada pelo Quarkus. [Código do Netty](https://github.com/netty/netty/blob/netty-4.2.20.Final/handler/src/main/java/io/netty/handler/ssl/SslContext.java) · [Guia de migração Netty 4.2](https://github.com/netty/netty/wiki/Netty-4.2-Migration-Guide) · [Validação TLS do pgJDBC](https://jdbc.postgresql.org/documentation/ssl/).

| Verificação | Resultado observado |
|---|---|
| BFF e certificado | O handler real do BFF recebeu HTTP 200 do pacote corrigido com a CA e retornou 503 `UPSTREAM_UNAVAILABLE` sem ela. O Next regular também retornou o total 28 |
| JDBC | O usuário de leitura consultou 28 registros publicados com `verify-full` e sessão marcada como TLS. A CA correta com o nome `localhost` falhou na verificação de identidade. A tentativa sem TLS foi rejeitada |
| Fronteira do leitor | `HEAD`, catálogo interno, administração e snapshot documental foram negados no leitor corrigido, sem desafio Basic |
| Knowledge original | Saúde `UP`, listagem interna com 28 projetos e administração anônima negada |
| MCP original | Descoberta bem-sucedida, 17 ferramentas anunciadas e `getProjectDetails` chegou ao Knowledge em leitura. O ID sintético inexistente retornou `found=false` |
| Portfolio AI original | Entrada vazia retornou HTTP 400 na validação anterior ao modelo. Uma consulta somente leitura confirmou que o manifesto de 392 documentos e 545 chunks do PGVector corresponde ao snapshot atual do Knowledge |

As sondas preservaram as publicações e os processos existentes. O leitor corrigido do ensaio foi encerrado. A consulta ao PGVector leu somente o manifesto e contagens. Os 89 testes offline do BFF também passaram.
