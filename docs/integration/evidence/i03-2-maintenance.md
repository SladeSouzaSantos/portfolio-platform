# I-03.2 · Janela de manutenção e teste de roteamento direto

**16/12/2026 · dev@31c590cd64d4a950dd4a40a653ba0a5f3c7a2873.** Linha de base para comparar `allow-direct-routing` no Docker Desktop 4.102.0 (247973), Engine 29.10.1 e WSL2. [Resultado da janela](i03-2-maintenance-result.md) · [Reconciliação do ambiente](i03-2-environment.md) · [Ensaios anteriores](i03-2.md)

## Estado e impactos antes da janela

| Recurso | Observação |
|---|---|
| Laboratório de identidade | Quatro containers parados. Quatro volumes nomeados preservados, confirmados pelo Engine com as mesmas datas de criação. O bloqueio `ISOLATION_REVIEW_REQUIRED` continua ativo |
| PostgreSQL do Knowledge | `portfolio-knowledge-local-postgres-1` healthy, volume `portfolio-knowledge-local_knowledge_data`, publicação em `127.0.0.1:5433` e política `unless-stopped` |
| PostgreSQL do Vector | `portfolio-vector-local-postgres-1` healthy, volume `portfolio-vector-local_vector_data`, publicação em `127.0.0.1:5434` e política `unless-stopped` |
| Consumidores Java | A leitura inicial encontrou listeners em 8083 e 8084. Na última inspeção, os processos Java com listeners em 8084 e 8081 tinham conexões ativas para 5433 e 5434, respectivamente. O reinício derruba essas conexões. Combinar com o responsável a interrupção dos consumidores antes da janela e validar a reconexão depois |
| Dependência de roteamento direto | Os containers de negócio em execução são os dois bancos e as sessões TCP observadas do host usam os binds em loopback. Nenhuma dependência de IP direto identificada nas conexões inspecionadas. A observação não cobre consumidores inativos ou remotos |
| Configuração do Engine | A propriedade está ausente no JSON de usuário `$HOME/.docker/daemon.json`. O arquivo efetivo lido no processo do Engine tem `allow-direct-routing: true`. Configuração posterior pendente de autorização |

Foram verificadas cópias byte a byte do arquivo de usuário e um snapshot do JSON efetivo. O diretório privado `infra/identity/.local/maintenance-4fad5ef909964326a0d4acba51fe5a85/` é ignorado pelo Git e sua ACL foi configurada para o usuário local e SYSTEM. `daemon-user-candidate.json` foi validado contra a cópia de usuário e acrescenta apenas `"allow-direct-routing": false`. O snapshot efetivo serve para comparação e fica fora dos arquivos de configuração usados pelo Desktop.

### Backups do Knowledge

O `pg_restore` da imagem PostgreSQL já em execução leu o índice e gerou o SQL integral de cada dump para `/dev/null`, sem conexão ao banco. Os arquivos entraram pela entrada padrão e o comando retornou sucesso. Os hashes SHA-256 abaixo fixam o conteúdo inspecionado. A validação comprova leitura do arquivo. Uma restauração funcional em PostgreSQL descartável exige ensaio separado. [Referência de pg_restore](https://www.postgresql.org/docs/18/app-pgrestore.html)

| Dump | Bytes | SHA-256 |
|---|---:|---|
| `knowledge-v6-pre-reconciliation-20261215-231633.dump` | 338579 | `ac1a0256a4f0da0338075a76412463cedf5dc54c924a96944d029468d5eade01` |
| `knowledge-v6-reconciled-20261216-163715.dump` | 342681 | `0f6b11840c1faf0df13d0e5550021f486ef0b20c40abe41ddec6ed532fedff77` |

## Ensaio pareado

Foram avaliados 63 prefixos específicos de IPv4 das interfaces, rotas ativas ou persistentes no Windows, rotas e endereços do WSL e do namespace do daemon, e faixas IPAM do Docker. A rota default foi excluída da comparação de sobreposição. As três faixas de ensaio estavam livres nesta coleta. Repetir a análise antes da comparação, pois os prefixos podem mudar durante o reinício.

| Uso | CIDR |
|---|---|
| Sonda DEV | `10.246.120.0/27` |
| Sonda TEST | `10.246.120.32/27` |
| Terceira bridge | `10.246.120.64/27` |

Faixas adicionais livres na mesma coleta, sujeitas a nova verificação antes de qualquer alteração do Compose. DEV `idp`, `web` e `session` poderiam usar `10.246.120.96/27`, `10.246.120.128/27` e `10.246.120.160/27`. TEST poderia usar `10.246.120.192/27`, `10.246.120.224/27` e `10.232.148.0/27` na mesma ordem. Nenhuma foi aplicada. A eventual recriação das redes existentes exige autorização própria.

O [ensaio descartável](../../../infra/identity/routing-probe.mjs) usa três bridges NAT, a imagem local fixada de PostgreSQL 18.7, instâncias em tmpfs e clientes sem privilégios. Há dois listeners em cada destino. O listener em 8443 é publicado apenas em 18443 e 19443 no loopback do Windows. O listener em 9000 representa uma porta de gestão e fica sem publicação. A configuração PostgreSQL dos destinos rejeita logins via rede. O ensaio verifica abertura TCP, antes da autenticação. A saúde e exposição da gestão real do Keycloak dependem de homologação própria. Não há montagem dos volumes nem uso de chaves e credenciais do laboratório.

```powershell
$env:BFF_INTEGRATION_ENABLED = 'false'
node infra/identity/routing-probe.mjs 10.246.120.0/27 10.246.120.32/27 10.246.120.64/27
```

Os controles positivos verificam a publicação pelo Windows e a disponibilidade dos listeners a partir da própria bridge. Os negativos cobrem os dois sentidos, uma terceira bridge e os caminhos pelo IP do container e por `host.docker.internal`. As sondas encerram apenas os containers e redes criados pelo ensaio. Código 2 registra uma conexão que deveria fechar. Código 1 indica medição inconclusiva ou falha de limpeza. [Publicação e roteamento direto](https://docs.docker.com/engine/network/port-publishing/)

### Linha de base com `allow-direct-routing: true`

Seis controles positivos passaram. As publicações foram efetivas apenas no loopback do host conforme o Engine. Nenhuma porta de gestão da sonda recebeu bind no Windows.

| Origem → destino | IP direto, publicada | Via `host.docker.internal`, publicada | IP direto, 9000 sem publicação |
|---|---|---|---|
| TEST → DEV | Aberta | Aberta | Bloqueada |
| DEV → TEST | Aberta | Aberta | Bloqueada |
| Terceira bridge → DEV | Aberta | Aberta | Bloqueada |
| Terceira bridge → TEST | Aberta | Aberta | Bloqueada |

Oito das 12 conexões negativas abriram TCP mesmo sem sobreposição nos CIDRs usados. Os quatro negativos da porta sem publicação passaram. A autenticação do PostgreSQL não foi usada para decidir se uma porta estava acessível. A execução retornou código 2 e encerrou as sondas. A primeira tentativa de preparação com Alpine encerrou antes de coletar resultados e foi descartada. Ambas as rodadas comparáveis usam PostgreSQL 18.7.

A coleta posterior já foi realizada. O daemon continuou em `true` após a alteração no arquivo de usuário. Consulte os [resultados da repetição, a reversão e a contingência](i03-2-maintenance-result.md).

## Procedimento condicionado à confirmação da janela

1. Confirmar a janela para os dois bancos e encerrar de forma coordenada os consumidores Java que estiverem conectados em `5433` e `5434`. A confirmação deve preceder qualquer escrita global ou reinício.
2. No Docker Desktop, abrir **Settings → Docker Engine**, acrescentar `"allow-direct-routing": false` como propriedade de nível superior, ajustar somente a vírgula necessária e clicar em **Apply & restart**. A alternativa documentada usa o arquivo de usuário `$HOME/.docker/daemon.json` e o comando `docker desktop restart`. Ambos preservam as outras opções. [Docker Engine settings](https://docs.docker.com/desktop/settings-and-maintenance/settings/#docker-engine) · [Docker Desktop restart](https://docs.docker.com/reference/cli/docker/desktop/restart/)
3. Aguardar o Engine responder. Conferir o novo JSON efetivo e verificar a diferença das configurações de usuário e efetiva. Se a opção não for respeitada ou qualquer outra opção de usuário divergir, interromper o ensaio e decidir a reversão. Conferir os quatro volumes, os containers dos dois bancos, os mounts, os binds e os healthchecks antes de retomar os consumidores.
4. Se as faixas continuarem sem conflitos, executar exatamente a mesma matriz descartável, com as mesmas opções. A decisão depende dos controles positivos e dos 12 negativos, incluindo acessos por `host.docker.internal` e ausência de acesso a 9000.
5. Para reverter, remover somente a propriedade acrescentada pela interface ou reaplicar a cópia original de usuário pelo mecanismo suportado e reiniciar na janela acordada. O arquivo efetivo da VM serve apenas de evidência. Após a reversão, conferir a configuração efetiva e os dois bancos novamente.

Se persistir acesso cruzado, se o Desktop ignorar a opção ou se a publicação exigida não funcionar, manter ambos os perfis parados e avaliar o controle em Docker Engine Linux isolado mediante aprovação. Redes exclusivamente internas continuam sem publicação efetiva. O passe na matriz descartável não autoriza remover o bloqueio nem substituir a homologação com os serviços reais. A topologia e os demais critérios continuam registrados no roadmap.

## Aceite no estado atual

| Critério | Resultado |
|---|---|
| Recuperação e regressão offline | 71 testes BFF e 3 testes offline de identidade aprovados, sem skips. Aviso conhecido `MODULE_TYPELESS_PACKAGE_JSON` |
| Prontidão da janela | Configurações protegidas, dois dumps do Knowledge legíveis e impacto nos bancos e consumidores identificado |
| Publicação e gestão na sonda | Loopback aprovado nos dois primeiros controles positivos. Quatro controles adicionais confirmaram os dois listeners em suas próprias bridges. Nenhum bind de gestão e quatro conexões externas à porta 9000 bloqueadas |
| Isolamento entre bridges | Reprovado na linha de base. O efeito da configuração candidata depende da segunda medição |
| Configuração final e IPAM | Pendentes. Os intervalos propostos são referências para um teste posterior e nenhuma rede existente foi recriada |
| Homologação do I-03.2 | Pendente. As provas de TLS, OIDC, credenciais cruzadas, autorização, proteção da gestão e persistência após reinício dependem da topologia aprovada |

Commits sugeridos

- `test(infra): medir isolamento entre bridges com redes descartáveis`
- `docs(integracao): registrar linha de base e janela do I-03.2`
