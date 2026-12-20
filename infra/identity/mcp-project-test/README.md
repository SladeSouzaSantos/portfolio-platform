# I-09 · Autorização de getProjectDetails na cópia Java

Modelos para TEST descartável. A revisão é `pos-ia@3ded6b0`. O POM original permanece intacto. A guarda é montada apenas na cópia e a configuração de TEST substitui integralmente o arquivo do serviço. Os certificados identificam exclusivamente atores sintéticos. A política de produção aguarda decisão sobre a fonte persistente de concessões e homologação OIDC.

## Reprodução

1. Criar `infra/identity/.local/i09-project-authz/mcp` a partir de `git archive 3ded6b0` do MCP Portfolio Server. Confirmar que o destino é novo. Copiar `ProjectTestGuard.java.in` para `src/main/java/dev/ia/ProjectTestGuard.java` e `application.properties.in` para `src/main/resources/application.properties` **da cópia**. Nunca aplicar os modelos ao serviço original.
2. Na cópia, compilar com Java 25 e `mvn -o -C -DskipTests package`. Usar o cache existente. Manter o build em modo offline.
3. A partir da raiz do Platform, com uma porta de loopback livre e reservada para TEST, executar o comando abaixo. O runner gera material efêmero, inicia o Java em HTTPS na porta escolhida e o catálogo sintético em uma porta efêmera. O catálogo responde apenas aos IDs de teste. A guarda exige certificado de cliente. O runner encerra seus processos ao finalizar.
4. Conferir os resultados sanitizados em `infra/identity/.local/i09-project-authz/synthetic-results.json`. Para revisar a apresentação, montar `ProjectDetailsTrial` em um app Next desconectado do produto. Alimentar `execute` apenas com os dois resultados capturados pelo adapter. A prova de interface usa a resposta Java validada e salva pelo runner. Nenhuma credencial é copiada para o visualizador.
5. Descartar apenas `infra/identity/.local/i09-project-authz` depois de conferir a propriedade dos processos e arquivos. Não versionar certificados, chaves, caches ou saídas brutas.

```powershell
node --conditions=react-server --import ./tests/bff/register-server-only.mjs infra/identity/mcp-project-test/run.mts 'C:/Program Files/Git/usr/bin/openssl.exe' 19444
```

A [evidência do I-09](../../../docs/integration/evidence/i09-mcp-project-authz-test.md) registra o que foi comprovado. A lista de concessões é estática e contém apenas IDs sintéticos. Os IDs admitidos na fixture são slugs ASCII e UUIDs. Essa restrição pertence ao ensaio e exige confirmação do contrato antes da adoção em DEV. A IA tem um certificado e regras de protocolo distintos. O ensaio usa somente a descoberta interna de Tools, sem iniciar Portfolio AI, RAG ou inferência.
