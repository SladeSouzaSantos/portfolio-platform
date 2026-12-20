# I-09 · Autorização da consulta na cópia Java

20/12/2026. Portfolio Platform `dev@6b60065`, MCP Portfolio Server `pos-ia@3ded6b0`, Quarkus 3.40.1.1 e Java 25. A cópia usou o POM original, configuração substituída para TEST e o [modelo de guarda](../../../infra/identity/mcp-project-test/README.md). Maven compilou em modo offline. A configuração e os serviços instalados de DEV ficaram fora do ensaio.

## Política e fonte das permissões

A sessão TLS autenticou certificados emitidos por uma CA efêmera. O Java usou a impressão digital do certificado de folha para selecionar uma concessão explícita, definida na guarda de TEST. O cliente autorizado precisava do certificado correspondente, de `mcp.getProjectDetails.execute` e de autorização sobre o ID canônico. Nomes, roles e permissões declarados em headers ficaram fora da decisão. O MCP recebeu apenas POST em `/mcp` e verificou método, nome e argumentos antes de encaminhar a chamada.

A política de TEST usa uma lista estática de projetos sintéticos. Para uma implantação real, propõe-se um registro administrativo de concessões no serviço dono do catálogo, consultado pela identidade delegada validada e pela chave `(iss, sub, operação, id)`. A origem, versionamento, revogação e consistência desse registro exigem decisão de arquitetura. Nenhum armazenamento definitivo foi introduzido.

## Matriz Java e adapter

| Ensaio | Resultado |
|---|---|
| Sem certificado de cliente | Falha de transporte antes de uma resposta HTTP |
| Certificado emitido pela CA sem concessão cadastrada | 403 vazio |
| Capacidade de execução e projeto de outro ator | 403 vazio. O mesmo resultado para ID inexistente sem concessão |
| Capacidade de execução e headers alegando identidade ou role privilegiada | 403 vazio para o projeto alheio |
| Ator sem capacidade e ator somente com descoberta | 403 na execução. O segundo obteve 200 em `tools/list` |
| Certificado do consumidor AI | Listagem 200. `tools/call` e descoberta do Console 403 |
| Operação fora do recorte, divergência de método, query e rotas alternativas | 403 |
| ID ausente, tipo incorreto, vazio, longo ou com argumento adicional | 400 |
| Contador do catálogo após controles negativos | Zero consultas |
| Ator autorizado e ID em maiúsculas | Resposta Java com projeto sintético para o ID canônico. Adapter validou DTO e links privados vieram nulos |
| Ator autorizado e ID cadastrado na concessão mas ausente no catálogo | Resposta válida com `found=false` e `data=null` |
| Correlação | UUID do BFF preservado e ecoado pelo Java em descoberta, listagem e consulta. Catálogo recebeu só os dois GETs canônicos autorizados |

O ensaio de transporte executou o MCP original com a guarda e o catálogo descartável, sem container ou banco. O Playwright reutilizou as **respostas Java capturadas e validadas pelo adapter** no formulário e painel já existentes. Conferiu detalhe estruturado, JSON, correlação e estado ausente em 1440 px claro e 390 px escuro, com teclado, movimento reduzido, sem rolagem horizontal e sem chamar o Java pelo navegador. A verificação visual é uma reprodução das respostas, separada do teste de transporte BFF–Java.

Passaram 12 testes Java direcionados de `ProjectServiceAccessTest` e `ToolExecutionTest`, TypeScript e ESLint do runner. Os testes anteriores de formulário, timeout, cancelamento e isolamento da rota continuam referenciados no [ensaio BFF](i09-mcp-project-trial-test.md). O produto e os checkouts Java originais não receberam arquivos executáveis do ensaio.

## G-01 e interoperabilidade

O mTLS deste ensaio homologou a decisão de autorização com identidades sintéticas verificadas, incluindo a distinção entre Console e identidade de serviço AI no protocolo. A interoperabilidade com o Portfolio AI completo e o fluxo OIDC real de execução continuam pendentes. Requerem distribuição corrigida do Keycloak e o contrato definitivo para concessão e revogação por projeto. `tools/call` continua fora dos caminhos do Console em DEV e PROD.
