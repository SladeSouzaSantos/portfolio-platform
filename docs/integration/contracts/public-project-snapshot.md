# Snapshot de projetos para RAG público · v1

O perfil descartável `public-snapshot-test` do Knowledge expõe `GET /api/v1/public-rag/snapshot` e `HEAD` pelo mesmo caminho. A rota exige certificado mTLS com o papel `knowledge-public-rag-snapshot`. As identidades de catálogo e snapshot interno não recebem esse papel. A identidade pública não acessa o snapshot interno, que mantém seu contrato. A rota é para um consumidor de serviço, fora da interface visitante.

## Dados e proveniência

Uma única instrução SQL combina a revisão vigente com a [projeção de projetos v2](knowledge-service.md#projetos-públicos-v2). O papel JDBC dedicado recebe leitura somente das colunas `id`, `name`, `summary` e `technologies` da view aprovada e da tabela de revisão. A view usa `portfolio_published` e a tabela de campos aprovados. A seleção exclui os registros retirados antes da geração.

| Campo | Valor e origem |
|---|---|
| `id` | `project:` seguido do ID exato do projeto. IDs de origem usam ASCII e preservam caixa |
| `projectId`, `name` | Identidade e nome da projeção v2 |
| `summary` | Resumo funcional aprovado, ou `null` na ausência de aprovação |
| `technologies` | Nomes de associações aprovadas na projeção. Lista ordenada, sem duplicatas |
| `provenance` | Mapa fixo de quatro campos com referências `public-project-v2.id`, `public-project-v2.name`, `public-project-v2.summary` e `public-project-v2.technologies` |
| `documentHash` | Digest do documento e da proveniência |

A proveniência informa a origem de aprovação do valor. Links, descrição técnica, caminhos, hashes de evidências, metadados de ingestão, notas internas e conteúdo do acervo permanecem fora da saída. O produtor admite até 2.000 projetos e 4 MiB de texto, falhando ao exceder. `total=0` é um estado válido.

## Versões e verificação

O envelope contém `schema="public-project-snapshot-v1"`, `epoch` UUID, `revision` inteira positiva, `snapshotHash`, `total` e `documents`. O documento não inclui hora de geração. O epoch e a revisão têm escopo próprio, sem vínculo com a versão do snapshot interno ou do pipeline de embeddings. Os documentos são ordenados pelo ID ASCII.

O digest SHA-256 usa campos UTF-8 precedidos pelo comprimento em 4 bytes big-endian. O documento usa, em ordem, o domínio `public-project-document-v1`, ID, ID do projeto, nome, marcador de resumo (`0` nulo ou `1` presente), resumo (`""` se nulo), quantidade de tecnologias em decimal, tecnologias na ordem enviada e as quatro referências de proveniência na ordem da tabela. O digest do envelope usa o domínio do schema, epoch, revisão decimal, total decimal e os hashes dos documentos ordenados. O consumidor valida a forma exata, limites, IDs, proveniência e ambos os níveis de hash. O hash protege a integridade do contrato. A autenticidade e a autorização dependem do canal mTLS e do serviço de origem.

O servidor envia `Cache-Control: no-store` e ETag forte `"public-project-v1-<snapshotHash>"`. O consumidor verifica se o ETag coincide com o corpo validado. Para confirmar a vigência, envia `HEAD` com `If-Match` do snapshot sempre antes de usá-lo. A revisão antiga recebe 412 sem o corpo retirado. Em falha de transporte, meio inesperado, formato inválido ou ausência de permissão, o cliente não fornece conteúdo anterior. [Semântica de If-Match no RFC 9110](https://www.rfc-editor.org/rfc/rfc9110#section-13.1.1).

## Invalidação e implantação

A V13 fica em `db/public-snapshot`, fora da localização padrão do Flyway. Suas alterações são opt-in. Ela cria o estado de revisão e triggers para mudanças em publicação, ID, nome e aprovações de resumo e tecnologias. Revisão e alteração confirmam na mesma transação. Retirada e republicação idêntica geram versões diferentes. Alterações em campos internos e edições de uma aprovação fora de publicação não precisam alterar o snapshot. Um restore de uma época anterior requer redefinir o epoch e invalidar os consumidores antes de servir tráfego.

A requisição lê uma revisão consistente. Uma resposta que já estava em voo pode conter a versão anterior à retirada. O ensaio vetorial confirma vigência antes da recuperação e após a composição, bloqueia gerações incompatíveis e descarta o contexto obsoleto. O contrato do Knowledge continua responsável apenas por servir e validar a revisão pública. Consulte as [evidências do snapshot](../evidence/i10-public-snapshot-test.md), as [evidências da indexação](../evidence/i10-public-vector-test.md) e os [limites de consistência](../portfolio-ai-public-rag-plan.md#indexação-em-test).
