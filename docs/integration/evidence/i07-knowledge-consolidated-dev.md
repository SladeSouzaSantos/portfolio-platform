# I-07 · Consolidação do Knowledge em DEV

A janela de 17–18/12/2026 transferiu seis arquivos do ensaio TEST ao checkout `pos-ia` do Knowledge `d57bec0`. Os seis SHA-256 coincidiram. A origem consolidada é `https://127.0.0.1:8084`. As aplicações originais foram encerradas graciosamente antes da transferência. O leitor de retorno na 8444 foi iniciado com o pacote fixado e conferiu os 28 pares aprovados antes da troca.

| Verificação em DEV | Evidência |
|---|---|
| Lista e interface | A lista Java e o BFF retornaram os 28 IDs e nomes aprovados. Playwright percorreu seis páginas, verificou cinco itens na primeira e três na última, e confirmou uma nova leitura com `no-store` ao clicar em **Atualizar lista**. |
| PostgreSQL Knowledge | V7 aplicada e 28 registros publicados. O PostgreSQL registrou a sessão TLS do papel `knowledge_studio_reader`, com SELECT nas três colunas autorizadas, sem escrita ou leitura de `repository_url`. Flyway automático ficou desativado durante o corte. |
| Fronteiras HTTP | GET público anônimo, catálogo com identidade MCP, snapshot com identidade AI e API administrativa com Basic e papel existentes. Foram negadas 14 combinações de acesso anônimo, papéis cruzados, caminhos e métodos. Certificado sem CA confiável e hostname divergente também falharam. |
| MCP | Discovery e 17 Tools anunciadas. `getProjectDetails` executou leitura via mTLS e retornou `found=false` para um ID sintético inexistente. |
| Portfolio AI | O snapshot real obtido por mTLS correspondeu ao manifesto existente em hash global, hashes por documento e revisão do pipeline. O início do AI registrou 392 documentos, 545 chunks, zero inserções, atualizações, remoções e novos embeddings. |
| Inicialização diária | O comando chamado por **Portfolio: Iniciar Backends** concluiu Knowledge, MCP e Portfolio AI. O ensaio incluiu a comparação antes de iniciar o AI. Em seguida, `yarn dev` iniciou o Next na 3000, e o Playwright repetiu a paginação e a atualização no Studio. |
| Custos e dados persistentes | As verificações acessaram os bancos em leitura. A geração vetorial existente foi preservada. A validação do Studio releu os projetos autorizados sem editar publicação. |
| Validações offline | 89 testes BFF passaram. Os resultados de regressão Java, build, lint e TypeScript da implementação estão também registrados na [homologação em TEST](../knowledge-consolidation.md#evidências-em-test). |

O leitor 8444 foi encerrado após a validação da rotina. O pacote e o procedimento de retorno foram preservados. O ambiente opera com três aplicações Java e os dois PostgreSQL existentes. O BFF usa a ativação DEV específica de Projetos. O manifesto, as listas privadas, as credenciais e as chaves permanecem na configuração local ignorada.
