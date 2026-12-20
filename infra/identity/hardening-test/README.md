# G-01 · Dois processos Next em TEST

Modelos inertes do [ensaio de concorrência](../../../docs/integration/evidence/g01-hardening-test.md). O emissor é uma fixture de identificadores aleatórios. As senhas sintéticas e o seletor de perfis pertencem exclusivamente a esta prova. Nenhuma rota de negócio, JWT ou chamada ao Keycloak. Nunca importar a aplicação, as regras de identidade ou os controladores de falha para DEV.

## Montagem

1. Usar uma pasta nova e ignorada em `infra/identity/.local/hardening`. Verificar a ausência de recursos homônimos. Copiar apenas os modelos desta pasta sem o sufixo `.in` e [prepare.mjs](../session-test/prepare.mjs.in). Executar o preparador uma vez para a CA, certificados e senhas. Não importar o realm. Criar `secrets/ring` e, com `node:crypto.randomBytes(32)`, gerar independentemente os arquivos `1` e `2` em hexadecimal sem newline com criação exclusiva e acesso privado.
2. Preparar o conteúdo Linux x64 glibc de `app/node_modules` com o lock de TEST e `npm ci --ignore-scripts`. Conferir integridades e SCA. Preparar para o navegador somente Playwright e playwright-core. Confirmar digests das três imagens e usar a sonda do [laboratório de descoberta](../discovery-test/README.md) antes de executar. Não reutilizar credenciais ou volumes existentes.
3. Na pasta descartável executar `docker --context desktop-linux compose up -d --pull never`. Parar se as duas redes não forem internas em modo isolated, houver participante externo, rota padrão, socket, porta publicada, volume persistente ou montagem gravável do host. Usar `/tmp` nos clientes. Materializar o conteúdo de `app/` e seus módulos somente no app. Copiar para o browser apenas `browser.mjs` e os módulos do navegador. Confiar na CA efêmera no perfil NSS vazio `/tmp/ff` com certutil verificado, sem ignorar TLS.
4. No app gerar `node setup.mjs schema`. Revisar o SQL e executar via socket no container session-db como postgres exclusivamente em `sessions_test`, com `psql -X -v ON_ERROR_STOP=1`. Para a carga, conceder temporariamente INSERT e UPDATE em `account` e `public."user"` a `sessions`, copiar apenas reader e observer para `/tmp` do app e executar `G01_SEED=1 node setup.mjs`. Mesmo em erro, revogar ambos os privilégios e remover as duas cópias. Aplicar `runtime.sql` para a ACL reduzida. Em falha descartar o ensaio.
5. Executar `node node_modules/next/dist/bin/next build` uma vez no app. Iniciar dois processos separados com `NODE_ENV=production G01_PORT=3100 KEY_VERSION=1 MAX_VERSION=2 node server.mjs` e o equivalente em 3101. Manter stdout e stderr privados em `/tmp/b3100.log` e `/tmp/b3101.log`. Usar a mesma compilação. A versão ativa controla escrita, o intervalo entre MIN_VERSION e MAX_VERSION controla leitura.

## Sequência de verificação

Cada palavra do navegador é uma execução de `node browser.mjs <modo>` em browser. Os comandos do controlador são argumentos de `KEY_VERSION=2 node admin.mjs` no app. A seleção é do leitor ativo mais antigo. Manter a ordem e parar em qualquer resultado inesperado. O controlador de interrupção só mira o PID de um worker local do ensaio.

| Ação | Execução |
|---|---|
| Contas e serialização | Navegador `init`, controlador `inspect`, `age`, `arm normal`, navegador `burst`, controlador `recent` e `inspect`. Conferir uma só rotação |
| Reinício e saídas | Controlador `kill 3101`, reiniciar 3101. Navegador `restart`, `single`, `login`, `global`. Conferir somente o observador |
| Corrida | Navegador `login`, controlador `arm after`, navegador `race`. Conferir descarte no banco |
| Interrupções | Para cada fase `before` e `after`, navegador `login`, controlador `arm <fase>` e `interrupt <fase>` em segundo plano. Imediatamente executar `fault` no navegador, reiniciar 3100 e verificar `expired` |
| Escrita simulada | Navegador `login`, controlador `arm write`, navegador `expired` |
| Chaves | Navegador `login`, `second`. Reiniciar 3101 com KEY_VERSION=2 e MIN_VERSION=1. Navegador `check`, controlador `inspect`. Reiniciar 3100 com as duas variáveis em 2. Navegador `key`, controlador `inspect` |
| Leitura e prazos | Retirar SELECT de sessions em lease somente durante `denied`. Repor e executar `restart`. Controlador `idle`, navegador `expired`, `login`. Controlador `absolute`, navegador `expired`, `login` |
| Escrita recusada | Controlador `arm after`. No banco efêmero executar `deny-write.sql` em segundo plano, imediatamente acionar `expired`. Verificar UPDATE negado e evento uncertain. Repor UPDATE em lease, conferir `inspect`. Novo `login`, `arm normal`, `burst`, `inspect` |

Executar `KEY_VERSION=2 node audit.mjs` no app. Conferir logs do Compose privadamente e agrupar eventos por tx sem exportar identificadores. O teste de falha só passa com a sequência de fases esperada e sem reapresentação. O tempo de pausa da fixture não modela um compromisso de latência.

Após confirmar propriedade e ausência de outros consumidores, retirar somente esse projeto Compose e os arquivos e imagens exclusivos. Conferir inventário de volumes antes e depois. Nunca arquivar perfis, logs brutos, senhas ou chaves.
