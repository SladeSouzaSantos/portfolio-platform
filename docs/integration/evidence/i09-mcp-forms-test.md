# I-09 · Formulários a partir do catálogo MCP

O formulário abre na área de descoberta e recebe o schema projetado pelo adapter do I-05.2. O Playground demonstrativo mantém seu contrato ilustrativo. A etapa utiliza as [evidências anteriores dos 17 schemas](i09-mcp-console-test.md#wire-e-apresentação) da revisão Java `3ded6b0` e a [prova de descoberta com OIDC em TEST](i03-i09-discovery-test.md).

Dez Tools renderizam um campo obrigatório do tipo string. Sete mostram entrada vazia. Somente `category` e `status` usam os enums do wire. `area` permanece um campo de texto com a checagem dos dois valores aceita pelo adapter. Os rascunhos ficam em memória na página de descoberta. A atualização do catálogo, a expiração e a troca de Tool removem o formulário anterior. O esquema JSON segue disponível e inalterado.

## Verificações

- **BFF, 16/16**. Os dois arquivos de teste MCP cobriram as 17 formas, a paridade do validador com o adapter e dez entradas inválidas. O teste da rota de descoberta confirmou o bloqueio padrão. As chamadas do adapter nos testes de resultados usam transporte em memória.
- **Qualidade**. TypeScript, ESLint dos arquivos alterados e build pela CLI Next já instalada. O Corepack tentou baixar o Yarn e encontrou falha de resolução de DNS. Inspeção dos 26 JS, sete HTML e 34 RSC públicos passou.
- **Playwright, quatro combinações**. As 17 Tools passaram em 1440 e 390 px nos temas claro e escuro, com movimento reduzido. Conferidos os campos obrigatórios, os dois seletores com os valores declarados, os formulários vazios, o acionamento da validação por teclado, a ausência de rolagem horizontal, o descarte do rascunho ao atualizar e a remoção da interface ao expirar a sessão. A fixture interceptou somente o GET do catálogo no navegador. A validação dos parâmetros não disparou requisições MCP adicionais.

## Limites do aceite

O G-01 segue aberto à espera de uma distribuição corrigida do Keycloak e da homologação final com o provedor real. A execução pelo Console depende de sessão válida, autorização por Tool e objeto e validação dos argumentos no servidor. O recorte não cria rota de execução, não habilita autenticação em DEV ou PROD e não repete os ensaios com Keycloak ou Java.
