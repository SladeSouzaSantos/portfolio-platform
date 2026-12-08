# TAREFA DE EXTRAÇÃO — MCP PORTFOLIO SERVER

Com base nos requisitos refinados, edge cases e diagramas de fluxo do MCP Portfolio Console — Developer Console, mapeados anteriormente:

1. Identifique todos os cenários de erro, validação e exceção de sistema, considerando:
   - Autenticação e autorização administrativa;
   - Conexão e negociação do protocolo MCP;
   - Descoberta e atualização de ferramentas;
   - Validação de parâmetros e JSON Schema;
   - Erros de transporte e protocolo JSON-RPC;
   - Erros semânticos na execução de ferramentas;
   - Timeout, desconexão e resultados de execução desconhecidos;
   - Gerenciamento do histórico de execuções.

2. Identifique os casos de sucesso (feedback positivo).

3. Identifique os estados de carregamento (Loading), ausência de conteúdo (Empty States), conexão, processamento e alertas (Warning States).

4. Gere o JSON de mensagens para cada um desses cenários, aplicando rigorosamente as diretrizes do System Prompt atual, especializado em Developer Experience (DX) e comunicação técnica.

Utilize o prefixo `MCP_` para as chaves semânticas das mensagens.

Diferencie explicitamente sucesso HTTP, sucesso do protocolo e sucesso da execução da ferramenta.

Não invente códigos de erro, funcionalidades ou comportamentos que não estejam previstos nos requisitos refinados.

Retorne exclusivamente o objeto JSON válido, respeitando o schema e os limites de caracteres definidos no System Prompt.