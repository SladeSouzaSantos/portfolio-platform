# I-09 · Consulta simulada de getProjectDetails

Portfolio Platform `dev@c010983` com as mudanças deste incremento. Referência Java `pos-ia@3ded6b0`. A [homologação de descoberta](i03-i09-discovery-test.md) registrou 403 para `tools/call`. A implementação Java original consulta o catálogo pelo ID normalizado, sem decisão de acesso por ator e objeto. O ensaio usa identidade, concessões, projetos e respostas MCP sintéticos. O transporte é injetado em memória e o produto não ganha rota de execução.

## Política exercitada

A execução é fixa em `getProjectDetails`. O servidor aceita um objeto com apenas `id`, valida com o I-05.2 e verifica a sessão, a capacidade `mcp.getProjectDetails.execute` e o acesso ao ID canônico. `mcp.discover` é insuficiente. O ensaio revalida o mesmo ator e sessão antes das chamadas simuladas e depois da consulta. A decisão depende de concessões do servidor, sem confiar em nomes de Tool, destinos, papéis ou correlação recebidos do navegador.

O adapter valida o envelope MCP e o DTO, incluindo correspondência de ID e projeção de links. Mensagens brutas do serviço ficam fora da resposta. O resultado distingue detalhe, ausência e erro. Um único UUID por tentativa acompanha descoberta, listagem, consulta e resposta. Cancelar encerra a espera local e descarta retornos tardios. O estado de processamento remoto fica desconhecido se a tentativa já foi despachada.

O painel de TEST reutiliza o formulário descoberto, as classes do Console, `ConsoleMotion`, `JsonCode` e `JsonTree`. Mostra os argumentos submetidos, estado de processamento, detalhe estruturado, JSON validado e correlação quando há resposta. As mensagens são resolvidas pelos catálogos pt-BR.

## Validações

- 22 testes MCP passaram. Seis são específicos desta consulta e cobrem argumentos, restrição de ambiente, sessão, autorização por Tool e objeto, ID canônico, correlação, sucesso, ausência, resposta inválida, timeout sem repetição, cancelamento e retirada de acesso em voo. Os 16 restantes são regressões dos contratos MCP com transporte simulado.
- TypeScript e ESLint direcionado passaram. A tentativa inicial de criar uma configuração PROD no teste revelou que o parser já recusa esse ambiente. A asserção passou a verificar o bloqueio no parser.
- Playwright passou em desktop de 1440 px no tema claro e mobile de 390 px no tema escuro, com movimento reduzido. A interação por teclado conferiu validação local sem envio, renderização estruturada e JSON, correlação no cabeçalho e na tela, acesso negado, ausência, contrato inválido, timeout, espera cancelada e nova consulta. Os pedidos seguiram para a rota descartável em loopback, com respostas do adapter via fixture. A decisão de acesso foi verificada pelo código do envelope.
- Build principal concluído pela CLI instalada do Next.js. O manifesto inclui apenas a rota de catálogo no módulo MCP. A inspeção de 26 JS, sete HTML e 34 RSC públicos passou, sem marcadores pesquisados de identidade, dados sintéticos ou rota do ensaio. A primeira compilação encontrou cache concorrente quando a fixture estava sob `.next`. A compilação e a rodada de navegador concluíram com a fixture em pasta ignorada separada. A instância e essa pasta foram descartadas.
- Comando para repetir a matriz offline

```powershell
node --conditions=react-server --import ./tests/bff/register-server-only.mjs --test tests/bff/mcp-project-trial.test.mts tests/bff/mcp.test.mts tests/bff/mcp-catalog.test.mts
```

## Bloqueadores

O G-01 segue aberto aguardando uma distribuição corrigida do Keycloak e homologação com o provedor real. A consulta real exige autorização por ator, Tool e objeto aplicada no Java e teste integrado dessa política. DEV e PROD continuam sem execução pelo Console. O ensaio não altera as outras 16 Tools nem os serviços Java.
