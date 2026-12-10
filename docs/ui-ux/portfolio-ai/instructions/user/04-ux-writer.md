# TAREFA DE EXTRAÇÃO — PORTFOLIO AI

Com base nos requisitos refinados, edge cases e diagramas de fluxo do Portfolio AI — Intelligent Career Assistant, mapeados anteriormente:

1. Identifique todos os cenários de erro, validação e exceção de sistema, considerando:
   - Validação de mensagens e perguntas;
   - Gerenciamento e isolamento de sessões;
   - Comunicação com o agente de inteligência artificial;
   - Falhas de conexão, timeout e limites de utilização;
   - Bloqueios de segurança e privacidade;
   - Ausência de evidências e respostas incompletas;
   - Gerenciamento do histórico de conversas.

2. Identifique os casos de sucesso (feedback positivo).

3. Identifique os estados de carregamento (Loading), ausência de conteúdo (Empty States), espera prolongada e alertas (Warning States).

4. Gere o JSON de mensagens para cada um desses cenários, aplicando rigorosamente as diretrizes do System Prompt atual, especializado em Human-AI Interaction e interfaces conversacionais.

Utilize o prefixo `AI_` para as chaves semânticas das mensagens.

Não invente códigos de erro, funcionalidades ou comportamentos que não estejam previstos nos requisitos refinados.

Retorne exclusivamente o objeto JSON válido, respeitando o schema e os limites de caracteres definidos no System Prompt.