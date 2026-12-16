# I-03.2 · Reconciliação do ambiente Windows e Docker

**16/12/2026 · dev@78f5b53d69f0558069461331fa22a271c10b23e8.** O workspace iniciou limpo e o laboratório estava parado. Esta inspeção preserva os resultados da rodada de conectividade anterior. [Evidência original](i03-2.md) · [Operação e recuperação](../../../infra/identity/README.md)

## Inventário observado

| Componente | Estado |
|---|---|
| Windows | 26H2, build 26300.10253. Registro de instalação em 14/12/2026 às 17:16:09 UTC |
| Virtualização | WSL 3.0.5.0 com a distribuição `docker-desktop` em execução como WSL2. Kernel `6.18.58.1-microsoft-standard-WSL2`. `wslinfo --networking-mode` retornou `nat`. `.wslconfig` declara `localhostForwarding=true` |
| Docker Desktop | 4.102.0, build 247973, informado pelo servidor. Engine 29.10.1 em Linux amd64 e Compose 5.8.1. Contexto ativo `desktop-linux` por named pipe local. Também existe o contexto `default`. Variáveis `DOCKER_HOST`, `DOCKER_CONTEXT`, `COMPOSE_FILE` e `COMPOSE_PROFILES` ausentes no processo observado |
| Docker Engine | Backend reportado `iptables` e nenhum aviso em `docker info`. O processo `dockerd` usa `/run/config/docker/daemon.json`, em namespace de rede separado da distribuição WSL. Configuração lida com campos filtrados, incluindo `allow-direct-routing: true` e `userland-proxy: false` |
| Firewall e encaminhamento do host | Perfis do Windows habilitados. A consulta `netsh interface portproxy show all` não registrou entradas. As seis portas reservadas ao laboratório ficaram sem listeners e fora dos intervalos TCP excluídos na leitura |
| Redes do laboratório | DEV `idp`, `session` e `web` em `172.19.0.0/16`, `172.20.0.0/16` e `172.21.0.0/16`. TEST `idp` em `172.24.0.0/16`. Todas internas e com gateway `.0.1` no respectivo bloco. A bridge padrão usa `172.17.0.0/16` e a do Knowledge, `172.18.0.0/16` |
| Containers e persistência | Quatro containers de identidade parados. DEV tem Keycloak, banco do IdP e banco de sessões. TEST tem o banco do IdP. Os quatro volumes de identidade constam no Engine com as datas de criação da rodada anterior. Inspeção dos containers confirmou os mounts dos bancos existentes. Diretórios privados dos dois perfis presentes |
| Imagens | Os digests locais de Keycloak 26.8.3, PostgreSQL 18.7 e HAProxy 3.4.9-trixie coincidem com o inventário anterior. A última permanece da avaliação diagnóstica. Nenhum download |
| Aplicação | Node 24.24.0 e Java Temurin 25.0.5.1. Regressão com `BFF_INTEGRATION_ENABLED=false`. O código e o exemplo mantêm o BFF desativado e rejeitam PROD |

O histórico registra os testes no mesmo dia da criação dos volumes, em 16/12/2026, após a data de instalação indicada pelo Windows. O commit que consolidou os ensaios, `78f5b53`, também é de 16/12. A versão do Engine, kernel e backend de firewall coincidem com o registro anterior. Não há inventário anterior à formatação que prove quando as opções de rede mudaram ou se o problema já ocorria.

## Hipóteses verificadas

| Hipótese | Evidência esperada | Verificação e resultado | Conclusão |
|---|---|---|---|
| Daemon incorreto ou redirecionamento externo ao projeto | Contexto remoto, override de CLI, proxy de portas no Windows ou listener/reserva nas portas do lab | Contexto Linux local confirmado. Sem overrides de processo, entradas de `portproxy` ou ocupação detectada nas portas planejadas | Hipótese sem suporte no inventário atual. Containers parados não permitem inferir a disponibilidade de portas após a partida |
| Publicação em bridge exclusivamente interna deveria funcionar | O Engine deveria aplicar a configuração de publicação com os serviços saudáveis, apesar de só terem redes internas | A evidência com serviços saudáveis mostra o bind solicitado na configuração e nenhuma publicação efetiva. A resposta de manutenção do Moby na discussão nº 53256 explica que a publicação depende da rede com gateway padrão do container. A discussão registra o mesmo sintoma em Ubuntu e macOS | Restrição conhecida do Engine. O resultado independe da reinstalação do Windows. A configuração atual com três redes internas mantém o laboratório parado |
| Acesso por IP publicado foi facilitado pela configuração do Engine | `allow-direct-routing` ativo no daemon que atende o projeto | Foi localizado `allow-direct-routing: true` no arquivo usado pelo processo ativo. O Engine reporta iptables. Na VM, `FORWARD` consulta `DOCKER-USER` antes de `DOCKER-FORWARD`, com aceitações de entrada nas interfaces próprias do Desktop. A consulta filtrada de `raw/PREROUTING` não encontrou regras que citassem os CIDRs do laboratório no estado parado | A opção permite roteamento direto às portas publicadas e é a principal hipótese para a divergência em bridges NAT. O caminho exato das conexões da rodada anterior e o efeito de trocar a opção continuam sem teste controlado |
| Sobreposição de endereços WSL e Docker | Um mesmo endereço de destino resolve para redes distintas do host e do Engine | `172.19.80.0/20` do WSL está contido na bridge `idp` de DEV. `Find-NetRoute` para `172.19.80.254` selecionou o adaptador WSL no Windows. `ip route get` no namespace do daemon selecionou a bridge privada DEV para o mesmo IP. A consulta não enviou pacotes | Sobreposição confirmada. Os alvos que aceitaram conexões indevidas na reprodução anterior estavam em outras faixas. A colisão merece tratamento próprio e não explica a ausência de publicação com redes internas |
| Origem indistinguível devido ao encaminhamento do Desktop | Caminhos diferentes podem convergir no encaminhamento pelo host | A documentação descreve a publicação por `com.docker.backend` no Windows. Os ensaios anteriores registraram 12 de 16 conexões negativas com o mesmo IP de origem do host. A leitura atual observou roteamento no Desktop e `userland-proxy: false`. Nenhuma sonda foi repetida | O IP de origem continua insuficiente como controle nesse desenho. O ponto exato da tradução de origem não foi estabelecido e a alternativa HAProxy segue rejeitada |
| Regressão já corrigida em uma versão próxima | Nota de versão ou issue confirmando correção para o mesmo caminho | Consultadas as notas do Desktop 4.102.0 e do Engine 29.10.1 e 29.10.2, a discussão nº 53256 e o relato Docker for Windows nº 13211 sobre sobreposição. Nenhuma correção confirmada para o acesso em questão | Uma atualização por si só não constitui solução comprovada. A troca de versão elevaria a quantidade de variáveis do teste |

Fontes oficiais da investigação. [Portas, NAT e roteamento direto](https://docs.docker.com/engine/network/port-publishing/) · [Filtragem com iptables](https://docs.docker.com/engine/network/firewall-iptables/) · [Rede do Docker Desktop](https://docs.docker.com/desktop/features/networking/) · [Rede WSL](https://learn.microsoft.com/en-us/windows/wsl/networking) · [Moby nº 53256](https://github.com/moby/moby/discussions/53256) · [Docker for Windows nº 13211](https://github.com/docker/for-win/issues/13211) · [Release notes do Docker Desktop](https://docs.docker.com/desktop/release-notes/#41020) · [Release notes do Engine 29](https://docs.docker.com/engine/release-notes/29/)

## Situação dos serviços Java

Os três repositórios locais estão na branch `pos-ia`, sem alterações reportadas, com os commits do inventário. A identificação em execução usou somente metadados de sockets, processos e Docker. [Inventário fixado](../references.json)

| Serviço | Revisão | Estado disponível |
|---|---|---|
| Portfolio Knowledge Service | `27e4b9c` | Porta `127.0.0.1:8084` com listener Java, coerente com o projeto. PostgreSQL separado em execução e healthy, publicado somente em `127.0.0.1:5433`, com volume próprio. Os seis arquivos Flyway V1–V6 existem na revisão. Os dez relatórios Surefire locais registram 50 testes aprovados, nenhum erro, falha ou skip, com carimbo em 16/12/2026. A consulta valida os relatórios existentes, sem reexecução |
| MCP Portfolio Server | `3ded6b0` | Porta `127.0.0.1:8083` com listener Java, coerente com a configuração. O metadado de linha de comando não confirmou o workspace de lançamento. Contrato MCP e dependências em execução permanecem sem verificação |
| Portfolio AI | `b2bb933` | Porta configurada 8081, sem listener no host durante a inspeção. Aplicação indisponível nesse endereço e horário. A prontidão de RAG e outros serviços permanece sem verificação |

O `.env` do Knowledge existe e contém uma declaração não vazia de `KNOWLEDGE_ADMIN_PASSWORD`. A verificação retornou apenas presença. A variável estava ausente no processo de inspeção, o que não informa o ambiente ou diretório de trabalho da JVM já em execução. O código configura Basic para DEV. Um teste autenticado futuro exige autorização própria, confirmação do diretório e das fontes de configuração efetivas, e fornecimento do segredo em memória. Tratar 401 e 403 como respostas HTTP de autenticação e autorização a investigar separadamente de falhas de transporte.

A aplicação efetiva das migrations, reconciliação de catálogo e integridade dos backups seguem como relato de recuperação. A presença do banco e dos arquivos e o resultado Surefire corroboram partes desse relato. Nenhum endpoint foi chamado e nenhuma consulta foi feita às tabelas do banco.

## Próxima verificação e decisão

1. **Configuração atual.** Avaliar uma mudança controlada de `allow-direct-routing` para `false` pela interface suportada do Docker Desktop, somente após autorização específica. Confirmar antes se a opção é respeitada pela versão instalada. O arquivo em `/run/config` é gerado pelo produto. A mudança é global, pode reiniciar o Engine e afeta também o PostgreSQL do Knowledge. Registrar o valor efetivo antes e depois, acordar uma janela e preparar reversão. Enquanto isso, preservar `ISOLATION_REVIEW_REQUIRED`.
2. **Ensaio com uma variável por vez.** Se houver autorização, separar a hipótese do daemon da sobreposição usando redes descartáveis de CIDR disjunto das rotas do host e do daemon. Primeiro comparar a configuração atual e a candidata mantendo imagens e demais opções constantes. Usar controles positivos pelo loopback, tentativas negativas entre os perfis e de uma terceira rede, por IP direto e via host. Verificar portas não publicadas e interfaces administrativas. A opção do daemon pode corrigir parte do acesso em bridge NAT. Ela não habilita publicação em redes exclusivamente internas.
3. **Comparação em Linux, se necessário.** Pedir aprovação para um Engine Linux isolado, inicialmente na mesma versão e com as mesmas imagens. Comparar bridge NAT e bridge interna e registrar flags, rotas, publicação e negações. Linux permite avaliar a seleção de rede sem o encaminhamento do Docker Desktop. A prova local nessa plataforma não homologa Windows ou PROD.
4. **Somente com nova decisão de arquitetura.** Se a comparação justificar, avaliar BFF em container ou motores independentes conforme a tabela.

| Opção | Custo e risco | Impacto em produção |
|---|---|---|
| Ajuste do daemon local mais IPAM de ensaio | Baixo custo adicional de CPU e memória. Possível reinício e indisponibilidade de outros projetos do Desktop. Sem sobrepor sub-redes ou excluir recursos existentes | Mudança de diagnóstico local. Política de rede de PROD exige desenho próprio |
| Comparação em Engine Linux independente | Custo moderado de VM ou host de teste, imagens, armazenamento e operação. Requer controle de versão, configuração e rotas para uma comparação válida | Pode informar a topologia, com homologação de produção independente |
| Next.js BFF em container | Custo moderado de build e runtime. Pode manter sessão e backchannel privados. Exige planejar acesso do navegador ao IdP, issuer, callback e TLS, e isolamento de DEV e TEST | Altera a unidade de entrega e o modelo de publicação do BFF. Exige revisão própria |
| Motores Docker independentes | Maior consumo de RAM, disco e manutenção. Rotas no host, compartilhamentos, disponibilidade e operação de dois contextos exigem validação | Aumenta a separação administrativa. Não implica adoção de dois motores em produção |

Ao retomar a homologação, exigir isolamento nos dois sentidos e de origem externa ao par, publicação seletiva, TLS, readiness, issuer, discovery, JWKS, PKCE S256, papéis, credenciais cruzadas e persistência após reinício. Sem esses resultados em conjunto, I-03.2 segue bloqueado e I-03.3 aguarda aprovação.

## Resultado desta rodada

- `npm.cmd run test:bff` aprovou 71 testes, incluindo i18n e fronteiras do BFF. `node --test infra/identity/lab.test.mjs` aprovou 3 testes, incluindo bloqueio anterior ao Docker. Nenhum skip. Aviso conhecido `MODULE_TYPELESS_PACKAGE_JSON`.
- `docker compose config --quiet` passou com ambos os exemplos. Apenas o modelo foi validado.
- A validação offline do material local dos dois perfis passou. A revisão documental confirmou 57 links locais, cinco alterações restritas a Markdown e `git diff --check`.
- A inspeção em Windows e WSL foi somente de leitura. Nenhuma pilha, sonda ou JVM foi iniciada ou parada. Não houve alteração em configurações, dados, credenciais ou código. Nenhum diagnóstico privado foi enviado para fora do ambiente. Graphify indisponível como MCP e sem grafo local encontrado.
- Aceite desta rodada cobre reconciliação, diagnóstico e regressão offline. A homologação de rede e identidade integrada permanece pendente.

Commit sugerido · `docs(integracao): registrar diagnóstico do Docker Desktop no I-03.2`.
