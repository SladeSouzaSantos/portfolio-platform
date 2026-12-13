# TAREFA DE EXTRAÇÃO — PORTFOLIO KNOWLEDGE SERVICE

Com base nos requisitos refinados, edge cases e diagramas de fluxo do Portfolio Knowledge Studio — Knowledge Management Platform, mapeados anteriormente:

1. Identifique todos os cenários de erro, validação e exceção de sistema, considerando:
   - Consulta pública sem Login, restrita ao recorte público e sem metadados privados;
   - Autenticação e autorização administrativa;
   - Consulta de registros, indicadores e relacionamentos;
   - Validação de formulários e regras de negócio;
   - Cadastro, edição, revisão e exclusão de registros;
   - Duplicidade e conflitos de edição concorrente;
   - Integridade referencial;
   - Controle de visibilidade e proteção de informações privadas;
   - Consulta de fontes e evidências documentais;
   - Geração, integridade e versionamento de snapshots;
   - Sincronização com os consumidores MCP e RAG;
   - Auditoria e rastreabilidade.

2. Identifique os casos de sucesso (feedback positivo).

3. Identifique os estados de carregamento (Loading), ausência de conteúdo (Empty States), processamento, dados desatualizados, sincronização pendente e alertas (Warning States).

4. Gere o JSON de mensagens para cada um desses cenários, aplicando rigorosamente as diretrizes do System Prompt atual, especializado em Knowledge Management, Data Governance e comunicação técnica administrativa.

Utilize o prefixo `KS_` para as chaves semânticas das mensagens.

Diferencie explicitamente o salvamento de um registro, a geração de um snapshot e a confirmação da sincronização com os consumidores.

Considere a política atualizada de consulta pública e administração autenticada: mensagens de Login, Logout, acesso negado e expiração não devem bloquear o catálogo público. Prévia administrativa não comprova autenticação ou autorização, e suas operações não recebem confirmação de persistência real.

Não apresente operações condicionais como funcionalidades já implementadas. Não invente códigos de erro, endpoints ou comportamentos que não estejam previstos nos requisitos refinados.

Retorne exclusivamente o objeto JSON válido, respeitando o schema e os limites de caracteres definidos no System Prompt.
