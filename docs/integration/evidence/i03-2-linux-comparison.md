# I-03.2 · Comparação em Docker Engine Linux

O [diagnóstico no GitHub Actions](https://github.com/SladeSouzaSantos/portfolio-platform/actions/runs/49931348359/job/153895416149) completou as duas rodadas NAT. O laboratório de identidade mantém `ISOLATION_REVIEW_REQUIRED` e `BFF_INTEGRATION_ENABLED=false`. No Docker Desktop, os ensaios anteriores registraram seis controles positivos e oito conexões TCP indevidas em 12 verificações negativas. Durante a manutenção, o daemon manteve o valor efetivo `true`. A evidência comparativa Linux fica registrada separadamente.

## Resultado registrado em Linux

No push `c61744c` para `dev`, o runner executou Docker Engine 29.10.1 com iptables e confirmou o valor efetivo de cada rodada.

| Medição | NAT com `true` | NAT com `false` |
|---|---|---|
| Controles positivos de loopback e da própria bridge | 6/6 | 6/6 |
| Conexão direta à porta publicada, da bridge oposta ou de uma terceira bridge | 4 abertas indevidamente | 4 bloqueadas |
| Conexão via gateway do host à porta publicada | 4 bloqueadas | 4 bloqueadas |
| Conexão direta à porta de gestão simulada sem publicação | 4 bloqueadas | 4 bloqueadas |
| Total de tentativas negativas bloqueadas | 8/12 | 12/12 |

O valor `false` satisfez a matriz NAT na topologia Linux medida. Na etapa posterior e independente, o Docker retornou código 1 numa operação de rede da bridge exclusivamente interna, antes de a sonda registrar seus controles positivos, o bind efetivo ou o resultado de loopback. O job geral terminou em falha. A causa dessa etapa permanece indeterminada nos logs disponíveis. Classificar o controle de publicação em rede exclusivamente interna em Linux como **inconclusivo**. As duas medições NAT foram concluídas e limpas antes dessa etapa. A evidência não homologa Docker Desktop, TLS, OIDC, gestão do Keycloak ou sessões reais. [Log do job](https://github.com/SladeSouzaSantos/portfolio-platform/actions/runs/49931348359/job/153895416149)

## Desenho do ensaio

O [workflow](../../../.github/workflows/i03-2-linux-diagnostic.yml) reserva um único runner padrão `ubuntu-24.04`, x64, hospedado pelo GitHub. O job tem limite de 15 minutos, somente `contents: read`, checkout fixado por SHA e sem persistência da credencial de checkout. Não há segredos fornecidos ao diagnóstico, eventos de pull request, execução agendada, cache ou publicação de artefatos.

O [orquestrador](../../../infra/identity/github-linux-diagnostic.sh) extrai os pacotes exatos `docker-ce` e `docker-ce-cli` 29.10.1 do repositório APT assinado do Docker, sem instalá-los no sistema nem fazer fallback de versão. Ele para o Engine pré-instalado **somente na VM descartável do job** para evitar que dois daemons administrem as mesmas regras. O daemon do ensaio usa socket Unix, diretórios próprios e configuração validada. O job confirma versão, backend iptables e argumento do arquivo lido pelo processo. As duas rodadas usam o mesmo runner, binários, imagem por digest, proxy desativado e CIDRs. Só muda `allow-direct-routing`. A ausência de um pacote fixado ou de um controle positivo deixa o ensaio inconclusivo. [Pacotes oficiais do Docker para Ubuntu](https://docs.docker.com/engine/install/ubuntu/)

A [sonda](../../../infra/identity/routing-probe.mjs) usa a mesma imagem PostgreSQL `18.7` com digest `sha256:64c8b0d31e4ab6ea665e8426ea406a94bf52de3c05b3a4a8bf713704eefa9328`. Os bancos de teste ficam em tmpfs, rejeitam login pela rede e servem apenas como listeners TCP. O ensaio usa três bridges descartáveis com os CIDRs do ensaio anterior. O job verifica sobreposição com as rotas IPv4 do runner antes de cada rodada. Nenhum container usa privilégios adicionais, Docker Socket, volumes de aplicação ou credenciais. A sonda encerra os containers e remove as redes que ela identificou na própria execução. O job encerra o daemon descartável e remove a chave temporária do APT.

| Medição em cada rodada NAT | Total | Caminho esperado na topologia candidata |
|---|---:|---|
| Loopback do runner | 2 | Conecta a `127.0.0.1:18443` e `127.0.0.1:19443` |
| Controles na bridge de destino | 4 | Conecta a 8443 e 9000 dentro de cada bridge |
| Bridge oposta e terceira bridge, IP direto à publicada | 4 | Bloqueado |
| Bridge oposta e terceira bridge, IP do host à publicada | 4 | Bloqueado |
| Bridge oposta e terceira bridge, IP direto à porta 9000 sem publicação | 4 | Bloqueado |

No Docker Desktop, `host.docker.internal` é fornecido pelo produto e alcança o host pelo seu encaminhamento. No Linux nativo, a sonda injeta explicitamente o nome com `--add-host host.docker.internal:host-gateway` e confere se ele resolve para o gateway IPv4 da bridge padrão do Engine dedicado. Isso compara o caminho via host sob as duas políticas locais e registra a diferença de implementação em relação ao Desktop. As tentativas medem abertura TCP, sem depender de uma resposta de autenticação. [Rede do Docker Desktop](https://docs.docker.com/desktop/features/networking/networking-how-tos/) · [Host gateway no Docker Engine](https://docs.docker.com/reference/cli/dockerd/#configure-host-gateway-ip)

O terceiro ensaio usa um serviço ligado apenas a uma bridge `--internal` com `allow-direct-routing=false`. Dois controles na própria bridge confirmam que os listeners respondem. A sonda confere o bind solicitado, o bind efetivo e a conexão pelo loopback. O resultado esperado é bind solicitado presente, sem publicação efetiva nem conexão pelo loopback. A ausência desses acessos com redes exclusivamente internas é documentada separadamente da prova de isolamento NAT. [Discussão Moby nº 53256](https://github.com/moby/moby/discussions/53256)

## Critérios de aceite e leitura do resultado

1. Confirmar a configuração de cada rodada no daemon que atende o socket dedicado. Qualquer falha de configuração, ferramenta, origem ou limpeza torna a rodada inconclusiva.
2. Executar os seis positivos e os 12 negativos nos dois valores. Uma conexão indevida na rodada `true` entra no relatório e permite que a rodada `false` prossiga. Se os resultados forem iguais, registrar a igualdade. Um resultado igual não comprova efeito causal da opção.
3. Para aceitar a topologia NAT candidata nesse host Linux, exigir seis controles positivos com `false`, as 12 conexões negativas bloqueadas e a ausência de publicação da gestão. Registrar o controle de bridge interna em separado.
4. A evidência do runner cobre o cenário Linux medido. Para liberar o I-03.2 ainda são necessárias uma decisão sobre a topologia de desenvolvimento, publicação e isolamento ponta a ponta, readiness, TLS, OIDC, gestão real e persistência. O I-03.3 permanece fora deste ensaio.

O resumo público do job contém versões e os resultados por origem, destino e caminho. A sonda Linux reduz mensagens de erro do Docker e mantém fora do resumo IPs efetivos do runner, material de identidade, dados locais e logs brutos do daemon.

## Disparo após aprovação

O gatilho exige um `push` para `dev` que altere o YAML do workflow, o orquestrador Bash ou a sonda JavaScript. Um commit limitado à documentação fica fora do filtro. O job também confirma o evento, o repositório de origem e a referência exata `refs/heads/dev`, além de rejeitar exclusões. Os dois scripts verificam o evento e a referência no runner. [Filtros de branch e caminhos do GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onpushpull_requestpull_request_targetpathspaths-ignore)

Para o commit público em `dev`, selecionar apenas estes arquivos.

- `.github/workflows/i03-2-linux-diagnostic.yml`
- `infra/identity/github-linux-diagnostic.sh`
- `infra/identity/routing-probe.mjs`
- `docs/integration/evidence/i03-2-linux-comparison.md`

Manter os documentos e snapshots locais da janela de manutenção fora desse commit público. Após aprovação explícita, selecionar os arquivos em `dev`, revisar o diff staged e registrar o commit. O push autorizado desse commit para `dev` dispara o diagnóstico. Na aba **Actions**, conferir o SHA executado e o resumo do job.

### Desativação após o diagnóstico

Depois de registrar o resultado e confirmar que o job terminou, desativar **I-03.2 Linux network diagnostic** pela aba **Actions → workflow → Disable workflow**. Isso preserva o arquivo e o histórico das execuções para revisão. [Desativação de workflows no GitHub Actions](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)

## Validação local

Na preparação, os 71 testes do BFF e os três testes offline da identidade passaram, sem saltos. Foram conferidos a sintaxe Bash e JavaScript, o lint da sonda, a estrutura do YAML e a recusa de execução fora do runner autorizado. Os cenários com Docker e sockets simulados validaram o tratamento de resultados e a limpeza. A disponibilidade dos pacotes e as medições reais das bridges NAT constam da execução acima.

Commit sugerido · `ci(infra): restringir diagnóstico do I-03.2 à branch dev`.
