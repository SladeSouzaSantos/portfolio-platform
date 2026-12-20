# G-01 · Modelos de avaliação descartável

Complemento do [laboratório de descoberta](../discovery-test/README.md). Os arquivos `.in` reproduzem os trechos usados em TEST. Não são uma configuração de DEV. Consulte as [evidências e limitações](../../../docs/integration/evidence/g01-session-test.md) antes de avaliar uma nova execução. Em particular, revisar o alerta da imagem do IdP.

## Diferenças de montagem

1. Usar os passos de preparação e isolamento do laboratório anterior em cópias limpas e ignoradas, sem reutilizar material emitido. Sobrepor os modelos desta pasta aos de descoberta sem o sufixo `.in`. Conservar os módulos originais de UI, o GET de TEST, a sonda de isolamento e a auditoria. Não copiar o material de TEST para a aplicação. O projeto `g01-ephemeral` precisa estar livre.
2. Usar `prepare.mjs` desta pasta e em seguida executar `node management.mjs` uma única vez antes da importação do realm. O segundo passo configura o mapper e o escopo opcional `kc-admin-api` exclusivamente para o cliente de controle. A conta do observador tem uma role auxiliar para receber a audiência e nenhuma permissão de descoberta.
3. Em `ai-lib` usar apenas bibliotecas públicas verificadas do cliente LangChain4j do AI, sem configuração ou código de negócio. Compilar `javac -proc:none -cp "ai-lib/*" AiCheck.java` com Java 25. Disponibilizar a classe em `/tmp` do participante `ai`. O teste usa o transporte Streamable HTTP, sem iniciar o AI e sem conectar modelos ou bancos reais.
4. Antes de autenticar, verificar as dez redes internas isoladas, oito participantes, rotas, montagens, ausência de portas publicadas e separação do controlador. A chave do controlador só pertence ao participante `control`. A identidade de serviço do AI só pertence a `ai`. Usar `setup.mjs` desta pasta para preparar o banco descartável. O DDL adicional cria `grants` sob `session_migrator`. Não há migration da aplicação.
5. Manter o perfil NSS inicial em `/tmp/ff` com a CA efêmera e sem cookies. A sonda Playwright cria perfis independentes no container. Copiar apenas `sessions.mjs` para o navegador, `control.mjs` para o controlador e os arquivos do app para o participante correspondente. Não publicar saídas brutas, cookies, históricos ou perfis.

## Sondas usadas

| Participante | Exemplos de execução interna | Verificação |
|---|---|---|
| browser | `node sessions.mjs a-login b-login o-login` | Dois perfis da conta leitora e um observador |
| app | `node policy.mjs audit`, `node policy.mjs negative observer`, `node policy.mjs rotate` | Concessões independentes, negativa Java e rotação concorrente |
| browser | `node sessions.mjs a-200 b-200 o-403 a-logout b-200` | Após reiniciar o BFF com o banco preservado, revogar apenas A |
| browser | `node sessions.mjs a-login a-all b-401 o-403` | Revogação da conta na aplicação |
| browser | `node sessions.mjs c-login c-logout c-sso c-end` | Reentrada pelo SSO e encerramento confirmado no IdP |
| control | `node control.mjs remove`, `restore` ou `logout` | Remover e repor a role ou encerrar o SSO da conta leitora |
| app | `node policy.mjs rights` ou `admin` | Forçar renovação após cada mudança e conferir a resposta no navegador |
| ai | `java -cp ".:/client/*" AiCheck` | Identidade de máquina, negativa de método e listagem |
| browser | `node sessions.mjs a-login a-parallel` | Oito GET após o limiar de renovação. Conferir rotações pelo audit |
| app | `node policy.mjs age`, `untouched`, `recent` | Simular inatividade, conferir após GET e após `a-activity` no navegador |
| app | `node policy.mjs idle observer` ou `absolute observer` | Alterar somente relógios de TEST e conferir 401 no browser |
| app | `node policy.mjs reuse`, `access_token`, `refresh_token` ou `delegated` | Usar um novo Login isolado por cenário. Conferir introspecção, renovação, validade residual e descarte |

As sondas operam na sessão mais antiga da conta indicada. As linhas são cenários com pré-condições próprias, não uma sequência automática. Verificar sessões antes de cada uma. `a-all` encerra sessões locais. O Logout do provedor é uma ação separada. Os POSTs de atividade e revogação pertencem apenas à cópia de TEST. Encerrar e descartar exclusivamente o projeto confirmado e a pasta privada conforme o procedimento anterior.
