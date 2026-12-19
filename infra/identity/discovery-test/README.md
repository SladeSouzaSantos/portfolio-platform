# Descoberta OIDC em TEST descartável

Material de revisão da [prova I-03/I-09](../../../docs/integration/evidence/i03-i09-discovery-test.md). Os modelos `.in` ficam fora do aplicativo, do classpath e do Compose normal. Nenhum modelo contém segredos gerados. Não habilitam autenticação nem substituem o bloqueio de `lab.mjs`. Nenhuma dependência foi adicionada ao produto.

## Como foi montado

1. Preparar uma pasta nova e ignorada em `infra/identity/.local/<ensaio>`. Usar cópias limpas do Platform em `app` e do MCP em `mcp`, sem ambientes locais, credenciais, caches ou recursos de DEV. Materializar os modelos sem o sufixo `.in` somente ali. Os caminhos relativos de `prepare.mjs` e do Compose dependem desse nível. O projeto Compose deve estar livre.
2. Antes do ensaio verificar imagens pelos digests do modelo e executar a sonda `node probe.mjs`. Exigir dois positivos e dois bloqueios cruzados. Conferir nos serviços as redes exclusivas internas em modo `isolated`, ausência de rota padrão, portas publicadas, socket e volumes compartilhados. Interromper se algum controle falhar. A sonda arquivada também usa tmpfs nos clientes para evitar volumes anônimos.
3. Na cópia Java adicionar somente `io.quarkus:quarkus-oidc` via BOM existente e usar as propriedades do modelo **em substituição** às originais de TEST. Empacotar com Maven, checksums estritos e Java 25. A guarda e a política de negação abrangem toda essa cópia. O destino de Knowledge é inacessível. Nunca transportar essas propriedades diretamente para DEV.
4. Na cópia Next usar as versões exatas da evidência. Preparar dependências Linux x64 glibc com integridade conferida e `npm ci --ignore-scripts` na preparação, antes da rede isolada. Remover a rota `catalog/route.ts` **da cópia** para usar `route.js`. Na página do catálogo importar `Access` de `./Access` e renderizar `<Access />` imediatamente antes de `<DiscoveredCatalog />`. Na configuração de TEST definir `logging: false`, `allowedDevOrigins: ["app.test.portfolio.test"]` e `serverExternalPackages: ["better-auth", "pg", "openid-client", "jose"]`.
5. Gerar material local com `node prepare.mjs` em pasta sem `secrets`. Subir com `docker --context desktop-linux compose up -d --pull never` e conferir o isolamento novamente. Disponibilizar os arquivos da aplicação e seus módulos Linux em `/tmp` do app por cópia. Gerar o SQL com `node setup.mjs schema`, revisar o DDL e aplicar apenas em `sessions_test` pelo socket local do container `session-db`, com `psql -v ON_ERROR_STOP=1` como postgres. O script assume `session_migrator` na transação. Rodar `node setup.mjs` no app para pré-vincular as duas contas sintéticas.
6. Executar o Next dentro do app com `node node_modules/next/dist/bin/next dev --hostname 0.0.0.0 --port 3100 --experimental-https --experimental-https-key /cert/app.key --experimental-https-cert /cert/app.crt --experimental-https-ca /cert/ca.pem`. Manter a saída privada em `/tmp/start.log`. Copiar para o browser somente o teste e módulos Playwright necessários. Confiar na CA descartável apenas no perfil Firefox `/tmp/ff` com NSS certutil verificado. Não ignorar erros TLS.

## Verificações dentro dos containers

- Em `browser` executar `node browser.mjs reader` e `node browser.mjs observer`, sequencialmente. O componente de acesso serve apenas de suporte ao ensaio. A sessão visual compartilhada de I-06 continua pendente.
- Executar `node browser.mjs reader expiry` e, durante a sessão ativa, `node matrix.mjs` no app. Esta sonda de servidor lê a concessão da conta sintética para testar o Java diretamente. Nunca importá-la em rotas. O teste negativo de chamada deve terminar antes do despacho.
- Executar `node browser.mjs observer revoke` e, enquanto aguarda, `node revoke.mjs` no app para verificar a troca e revogar apenas a sessão do observador.
- Parar só o MCP de TEST e executar `node browser.mjs reader unavailable`. Conferir `node audit.mjs` no app e examinar apenas contagens de marcadores sensíveis nos logs. A auditoria não substitui SCA ou análise integral de logs.
- Confirmar propriedade e descartar o projeto Compose com `down`, imagens exclusivas e a pasta privada. Não executar limpeza global.

Os modelos preservam os trechos do ensaio para revisão. A montagem foi manual. Os diagnósticos arquivados omitem mensagens de exceções e o teste de capacidade usa uma asserção em lugar da impressão do claim.
