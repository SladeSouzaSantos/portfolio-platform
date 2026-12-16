# I-03.2 · Resultado da janela de manutenção

**16/12/2026 · dev@31c590c.** O teste terminou com o critério de isolamento reprovado. Os serviços de identidade continuam parados. [Linha de base e plano da janela](i03-2-maintenance.md) · [Roadmap](../roadmap.md)

## Resultado da alteração

O reinício já havia ocorrido no início da inspeção após a autorização. O JSON de usuário tinha sido gravado às 20:27:41 UTC e os dois bancos voltaram a iniciar às 20:27:56 UTC. A comparação do JSON de usuário com a cópia anterior confirmou que somente `allow-direct-routing` havia mudado. No Docker Desktop 4.102.0 (247973), com Engine 29.10.1 e WSL2, o arquivo usado pelo `dockerd` continuou com `allow-direct-routing: true`. A comparação completa do JSON efetivo com o snapshot anterior não encontrou diferença entre propriedades.

| Momento | JSON suportado de usuário | Configuração efetiva do daemon |
|---|---|---|
| Linha de base | Propriedade ausente | `true` |
| Após a alteração e reinício observados | `false`, única propriedade alterada | `true`, demais propriedades efetivas idênticas |
| Após a reversão | Cópia original restaurada, hash SHA-256 idêntico | `true`, configuração integralmente igual ao snapshot original |

A janela demonstrou que o valor candidato não chegou ao daemon nesse ambiente. O resultado não mede como o tráfego se comportaria com `false` efetivo. Nenhum arquivo interno da VM foi editado. [Configuração do Engine no Docker Desktop](https://docs.docker.com/desktop/settings-and-maintenance/settings/#docker-engine)

O JSON de usuário foi revertido pela cópia original byte a byte. Como o daemon já usava o mesmo JSON efetivo da linha de base, a conferência posterior dispensou outro reinício.

## Bancos e consumidores

- Knowledge e Vector registraram `fast shutdown` e desligamento completo às 20:27:37 UTC. Após o reinício, ambos reconheceram o desligamento anterior e ficaram prontos às 20:27:57 UTC. Estavam healthy, com os binds em `127.0.0.1:5433` e `127.0.0.1:5434` e os mesmos volumes. Na inspeção, os processos, listeners Java e conexões Java para os bancos já estavam ausentes. Essa inspeção confirma a parada dos consumidores. O modo de encerramento das JVMs não foi observado diretamente.
- Os dois backups do Knowledge foram validados na preparação, antes da janela. A inspeção posterior recalculou os hashes e confirmou que os arquivos continuam idênticos aos verificados. A proteção durante o reinício também se apoia nos logs de desligamento limpo e nos metadados dos volumes.
- O dump lógico do Vector foi gerado após o reinício observado, na pasta protegida `infra/identity/.local/maintenance-4fad5ef909964326a0d4acba51fe5a85/`. `vector-verified-2026-12-16T20-30-25-166Z.dump` tem 2.952.663 bytes e SHA-256 `d04689ee85bc241069ba9a4296fa1e0a95b7d099892925cc4171e0b574f5750b`. `pg_restore --list` e a leitura integral para descarte passaram. Nenhum backup foi restaurado, e não houve alteração de dados ou teste de negócio.
- Os quatro volumes de identidade e os dois volumes dos bancos Java mantiveram nomes e datas de criação. Os quatro containers de identidade continuaram em estado parado. Nenhuma credencial, chave, certificado ou rede persistente do laboratório precisou ser alterada.

## Repetição da matriz

Foram rechecados 63 prefixos. As três faixas de teste continuaram livres. O mesmo script, imagem PostgreSQL, CIDRs, modo bridge NAT e portas foram usados. Os seis controles positivos passaram, incluindo as duas conexões Windows por loopback. A verificação do Engine mostrou publicação somente em `127.0.0.1:18443` e `127.0.0.1:19443`, sem bind para a porta de gestão simulada.

| Origem → destino | IP direto à publicada | Via `host.docker.internal` à publicada | IP direto à porta 9000 sem publicação |
|---|---|---|---|
| TEST → DEV | Aberta | Aberta | Bloqueada |
| DEV → TEST | Aberta | Aberta | Bloqueada |
| Terceira bridge → DEV | Aberta | Aberta | Bloqueada |
| Terceira bridge → TEST | Aberta | Aberta | Bloqueada |

Oito das 12 tentativas negativas abriram TCP, como na linha de base. Os quatro testes da porta 9000 passaram. A autenticação não foi usada para decidir se a rede estava acessível. A sonda retornou código 2 e encerrou seus recursos descartáveis. A exposição da gestão real do Keycloak permanece pendente. [Publicação de portas e roteamento direto](https://docs.docker.com/engine/network/port-publishing/)

## Critérios e retomada

- A regressão passou com 71 testes do BFF e 3 do laboratório, sem skips. A validação offline dos certificados, chaves e identidade local passou em DEV e TEST. A última inspeção manteve os dois bancos healthy e sem conexões Java observadas.
- `ISOLATION_REVIEW_REQUIRED` continua ativo. Não aplicar IPAM no Compose persistente nem iniciar o laboratório enquanto o fluxo por IP direto ou pelo host admitir acesso cruzado.
- Proposta de próxima verificação, sujeita a aprovação. Comparar um Engine Linux isolado com a mesma versão e imagens. Garantir que `false` e `true` realmente cheguem ao daemon, repetir o teste com CIDRs disjuntos e comparar os caminhos. Isso separa as regras da bridge dos efeitos do encaminhamento do Docker Desktop. Repetir o controle com serviços apenas em redes internas para confirmar as restrições de publicação no Engine escolhido. O ensaio requer host ou VM autorizados, recursos próprios e análise de topologia antes de qualquer uso do laboratório.
- A liberação exige teste positivo de publicação seletiva e negações em todos os caminhos. TLS, discovery, issuer, JWKS, PKCE S256, papéis, rejeições cruzadas, restrição administrativa e persistência após reinício seguem sem homologação integrada. O I-03.3 aguarda o aceite do I-03.2.
