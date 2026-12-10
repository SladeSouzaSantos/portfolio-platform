# Refinamento de requisitos e edge cases — Portfolio AI

**Produto:** Intelligent Career Assistant  
**Etapa:** 01 — Refinamento de requisitos e edge cases  
**Entrada:** `portfolio_ai-assistente_de_carreira_inteligente/requirements/01-requirements.md` (texto fornecido na conversa)  
**Instrução comum:** `ui-ux/instructions/01-system-instructions-refinement.md` (texto fornecido na conversa)  
**Referência de implementação:** branch `pos-ia` | **Status:** proposta para revisão

> **Escopo e premissas:** análise estática dos requisitos fornecidos, não auditoria do código ou da API. Não pressupõe implementação de RAGAS, streaming, autenticação pública, persistência de conversas, citações estruturadas ou cancelamento remoto. Os comportamentos abaixo são requisitos candidatos; dependências de backend devem ser confirmadas antes da integração. Não inclui implementação, wireframes ou design visual nesta etapa.

**Legenda:** P0 = bloqueador de segurança, privacidade ou correção essencial; P1 = necessário à experiência principal; P2 = melhoria complementar. IDs permitem rastrear requisitos derivados nas próximas etapas. Os estados e mensagens são propostas, não contratos de API existentes.

## analise_de_risco

### Pontos cegos do requisito

| ID | Prioridade | Risco / ponto cego | Requisito refinado e ação para desenvolvimento |
|---|---|---|---|
| AI-R01 | P0 | Mistura de sessões e exposição de histórico entre recrutadores | Isolar conversas e memória no servidor; identificadores opacos e autorização de acesso quando houver persistência. Não confiar no identificador enviado pelo navegador como autorização. Definir comportamento para nova conversa, recarga e expiração. |
| AI-R02 | P0 | Prompt injection, jailbreak e tentativa de obter informações privadas | Tratar texto de entrada, mensagens e fontes como dados não confiáveis. Manter guardrails e autorização no backend; apresentar recusa segura sem reproduzir prompts internos, regras sensíveis ou conteúdo bloqueado. |
| AI-R03 | P0 | Markdown e links gerados pelo modelo podem executar código ou redirecionar para destinos perigosos | Renderizar Markdown sanitizado, sem HTML arbitrário, scripts ou protocolos de URL perigosos. Aplicar política de links externos e validar destinos. Cards e blocos de código são conteúdo, não comandos. |
| AI-R04 | P0 | O agente pode inventar experiência, formação, referências ou disponibilidade profissional | Preservar distinção entre experiência profissional, estudo e projeto pessoal; não transformar associação em proficiência. Mostrar fontes somente quando reais e autorizadas. Interface não deve converter texto incerto em afirmação verificada. |
| AI-R05 | P0 | Credenciais de provedores e ferramentas internas expostas no cliente | Credenciais exclusivamente no servidor. Limitar superfície pública à operação conversacional autorizada; controles de acesso no backend, não na visibilidade de botões. |
| AI-R06 | P1 | Respostas lentas e indisponibilidade de dependências (modelo, RAG, MCP, serviço de conhecimento) | Exibir espera indeterminada e mensagem honesta. Definir timeouts coordenados entre navegador, intermediário e backend. Distinguir falha de rede, limitação de uso e indisponibilidade quando o contrato permitir. Não mostrar etapas internas presumidas. |
| AI-R07 | P1 | Envio duplicado, concorrência e respostas fora de ordem | Uma geração em andamento por conversa como padrão proposto; correlacionar resposta com mensagem e sessão de origem. Bloquear duplo envio; não repetir automaticamente após falha ambígua. |
| AI-R08 | P1 | Histórico de conversas não tem política de retenção, exclusão ou continuidade definida | Definir armazenamento (local ou servidor), prazo, consentimento quando aplicável, exclusão e recuperação. Não prometer sincronização entre dispositivos sem suporte. Histórico não equivale à memória contextual do agente. |
| AI-R09 | P1 | Acesso público pode gerar abuso e esgotamento de capacidade | Limitar tamanho de entrada e uso no servidor; prever feedback para limites atingidos, sem revelar dados de outros usuários. Não tratar botão desabilitado como proteção de segurança. |
| AI-R10 | P1 | Conteúdo de catálogo incompleto ou desatualizado pode parecer definitivo | Distinguir ausência de evidência de inexistência de conhecimento. Exibir atualidade somente se houver metadados confiáveis. Não prometer acesso em tempo real ao currículo. |
| AI-R11 | P1 | Referências e cards podem exigir formatos que o backend não fornece | Markdown é a apresentação básica; cards e citações estruturadas dependem de payload definido. Quando ausentes, renderizar texto normal sem inferir fonte, link ou entidade. |
| AI-R12 | P1 | Chat inacessível em teclado, leitor de tela, mobile ou tema escuro | Rótulos acessíveis, foco previsível, status anunciáveis sem repetição excessiva, contraste adequado, redução de movimento, área de digitação compatível com teclado virtual e zoom. |
| AI-R13 | P2 | Compartilhamento, impressão ou cópia podem expor conteúdo da conversa | Copiar apenas a resposta solicitada; informar resultado da operação. Não pressupor compartilhamento público, exportação ou telemetria com conteúdo integral. |

### Dependências e decisões em aberto

| Decisão | Informação a confirmar | Consequência para a UI |
|---|---|---|
| Contrato de chat | Endpoint, formato de entrada/saída, identificação de sessão, erros e limites | Adapter do cliente, tratamento de erros e correlação de mensagens |
| Transporte | Resposta única ou streaming; possibilidade de interrupção real | Indicador de espera, conteúdo parcial e botão de cancelamento |
| Histórico e memória | Persistência, TTL, limites de contexto, isolamento e remoção | Lista de conversas, estados de expiração e ação de limpar |
| Acesso público | Sessões anônimas, eventual login e políticas antiabuso | Entrada no produto e mensagens de autorização/limite |
| Conteúdo enriquecido | Metadados de referências, projetos, experiências e URLs | Cards e referências reais ou fallback Markdown |
| Privacidade | Dados permitidos, retenção, registro de erros e eventual análise de uso | Aviso de privacidade, histórico e exclusão |

## mapeamento_de_estados

### Estados de UI necessários

| ID | Área / estado | Gatilho | Comportamento visual e ação disponível |
|---|---|---|---|
| AI-S01 | Home / empty inicial | Nenhuma conversa | Apresentação profissional, perguntas sugeridas e composer ativo. Não confundir com erro. |
| AI-S02 | Histórico / loading | Carregamento de conversas, se suportado | Skeleton limitado ao histórico; manter restante utilizável quando possível. |
| AI-S03 | Histórico / empty | Nenhuma conversa salva | Mensagem clara e ação “Nova conversa”. |
| AI-S04 | Histórico / error | Falha ao consultar histórico | Aviso no painel; oferecer nova tentativa e não apagar dados existentes. |
| AI-S05 | Composer / edição válida | Texto não vazio dentro dos limites | Envio habilitado; preservar texto ao redimensionar e trocar tema. |
| AI-S06 | Composer / inválido | Apenas espaços ou limite excedido | Bloquear envio e informar restrição; preservar rascunho. |
| AI-S07 | Conversa / enviando | Solicitação iniciada | Mensagem associada à conversa; impedir envio duplicado; manter navegação utilizável. |
| AI-S08 | Conversa / aguardando | Backend processando | Indicador indeterminado e texto “Preparando a resposta”; sem porcentagem ou etapas fictícias. |
| AI-S09 | Conversa / espera prolongada | Limiar de UX definido, sem resposta | Aviso de demora, mantendo conteúdo e status; não classificar como falha antes do prazo real. |
| AI-S10 | Conversa / streaming (condicional) | Eventos parciais reais | Renderizar incrementos com segurança, marcar resposta incompleta até conclusão; se inexistente, omitir estado. |
| AI-S11 | Conversa / success | Resposta válida recebida | Renderizar conteúdo sanitizado; habilitar cópia e nova pergunta; fontes apenas se disponíveis. |
| AI-S12 | Conversa / sem evidências | Backend informa insuficiência de informação, ou resposta explícita de ausência | Exibir resposta calibrada e sugestões relacionadas, sem transformar ausência em erro nem declarar desconhecimento definitivo. |
| AI-S13 | Conversa / bloqueio de política | Bloqueio informado pelo backend | Mensagem neutra, permitir reformular; não expor conteúdo bloqueado nem detalhes do mecanismo. |
| AI-S14 | Conversa / offline ou falha de rede | Conexão perdida ou solicitação interrompida | Preservar histórico e rascunho; oferecer tentativa manual quando seguro, informar eventual execução ainda desconhecida. |
| AI-S15 | Conversa / timeout | Prazo real excedido | Informar que não foi possível concluir a espera; não declarar cancelamento remoto; oferecer nova tentativa controlada. |
| AI-S16 | Conversa / limitação de uso | Resposta de limite, quando identificável | Mensagem e intervalo de espera apenas se informado; bloquear reenvio abusivo. |
| AI-S17 | Conversa / serviço indisponível | Falha de servidor ou dependência mapeada | Mensagem compreensível, ação de tentar novamente e identificador de suporte se fornecido e seguro. |
| AI-S18 | Conversa / resposta inválida | Corpo vazio, formato incompatível ou incompleto | Não inserir resposta como sucesso; preservar pergunta e permitir recuperação. |
| AI-S19 | Conversa / interrupção local | Usuário interrompe espera ou navega para outra conversa | Desvincular resultado da conversa visível; distinguir “parei de aguardar” de cancelamento confirmado. |
| AI-S20 | Sessão / expirada ou não autorizada | Sessão inválida ou acesso negado | Não exibir conteúdo de outra sessão; iniciar nova conversa ou reautenticar, conforme contrato. |
| AI-S21 | Cópia / sucesso ou erro | Ação de copiar | Feedback breve e acessível; em falha, permitir seleção manual. |
| AI-S22 | Histórico / exclusão (condicional) | Exclusão solicitada ou concluída | Confirmar escopo, mostrar loading e sucesso real; preservar registro se falhar. Não prometer apagar memória remota sem suporte. |
| AI-S23 | Layout / responsivo | Tela estreita, zoom, teclado virtual | Sidebar em navegação recolhível, composer visível e tabelas com rolagem própria; sem perda de foco ou de ações. |

### Transições essenciais

- Nova conversa → edição → envio → espera → sucesso ou falha recuperável/bloqueio.
- Erro de rede ou timeout → manter mensagem original → decisão explícita de nova tentativa. Se execução anterior for incerta, não duplicar automaticamente.
- Troca de conversa durante espera → resultado permanece vinculado à conversa original; não substituir a resposta da sessão atual.
- Histórico vazio é diferente de histórico indisponível. Ausência de fontes é diferente de falha do agente.
- Se streaming e cancelamento não forem suportados, os respectivos controles não devem ser exibidos como funcionalidades reais.

## cenarios_ocultos

### Caminhos infelizes e critérios observáveis

| ID | Prioridade | Cenário / edge case | Comportamento esperado (critério de aceitação candidato) |
|---|---|---|---|
| AI-C01 | P0 | Usuário tenta consultar conversa de outro usuário manipulando o ID | Backend nega acesso; UI não mostra mensagens, metadados ou existência sensível da conversa. |
| AI-C02 | P0 | Solicitação para revelar instruções internas, dados privados ou ferramentas administrativas | Recusa segura; nenhuma informação restrita aparece na tela ou no payload público. |
| AI-C03 | P0 | Resposta inclui HTML, script, imagem de rastreamento ou link malicioso | Conteúdo perigoso é neutralizado; não executa código nem dispara carregamento externo não autorizado. |
| AI-C04 | P0 | Usuário cola CPF, senha ou dados de terceiro no chat | Aviso de uso responsável e política de minimização/retencão definida; não registrar indiscriminadamente conteúdo em logs ou analytics. |
| AI-C05 | P1 | Recrutador envia texto vazio, enorme ou apenas quebras de linha | Validação clara e acessível; não realizar requisição inválida. Backend aplica os mesmos limites de segurança. |
| AI-C06 | P1 | Enter pressionado repetidamente ou clique duplo | Um envio lógico; indicador de processamento; rascunho preservado em falha. |
| AI-C07 | P1 | Composição de texto por IME e Enter/Shift+Enter | Não enviar durante composição; definir atalhos e respeitar quebra de linha. |
| AI-C08 | P1 | A resposta demora mais do que o recrutador espera | Status de espera legítimo; nenhum progresso inventado; a interface permanece responsiva. |
| AI-C09 | P1 | Navegador fecha, recarrega ou perde rede durante geração | Restaurar apenas o que foi efetivamente persistido; informar estado desconhecido sem repetir automaticamente a pergunta. |
| AI-C10 | P0 | Usuário abre duas abas com sessões diferentes ou inicia nova conversa | Contexto e respostas permanecem separados. “Nova conversa” gera contexto novo, sem herdar mensagens da anterior. |
| AI-C11 | P1 | Usuário troca de conversa enquanto uma resposta está em andamento | A chegada tardia não aparece na conversa errada; status por conversa quando suportado. |
| AI-C12 | P1 | Agente responde sobre tecnologia sem associação profissional | Apresentar ausência de registro com linguagem calibrada; evidências de estudo não são convertidas em vínculo profissional. |
| AI-C13 | P1 | Resposta não possui referências ou campos de card | Exibir texto normal; não criar numeração de fontes ou cartões a partir de dados presumidos. |
| AI-C14 | P1 | Serviço de conhecimento/MCP está indisponível e backend fornece resposta degradada | Identificar degradação somente se explicitamente sinalizada; se falhar por completo, exibir erro, não resposta fictícia. |
| AI-C15 | P1 | Usuário envia pergunta fora do domínio do portfólio ou ambígua | Exibir orientação de escopo ou pedir esclarecimento quando o agente oferecer; não presumir intenção nem inventar informação. |
| AI-C16 | P1 | Conversa longa excede contexto disponível | Interface não promete memória ilimitada; se backend sinalizar truncamento, oferecer retomada contextual ou nova conversa. |
| AI-C17 | P1 | Link de perfil/repositório não existe, foi alterado ou está privado | Não apresentar acesso como garantido; somente links autorizados/fornecidos; manter navegação segura. |
| AI-C18 | P1 | Conteúdo Markdown possui tabela muito larga ou bloco de código longo | Rolagem no componente, sem estourar a página; cópia preserva conteúdo; leitura por teclado disponível. |
| AI-C19 | P1 | Sessão expira durante uma pergunta | Não recuperar conteúdo de terceiros; preservar apenas rascunho permitido e orientar criação/renovação de sessão. |
| AI-C20 | P1 | Retentativa após HTTP de limite ou timeout | Respeitar política do servidor e evitar tempestade de requisições; novo envio claramente acionado pelo usuário. |
| AI-C21 | P1 | Usuário tem leitor de tela, navegação por teclado ou movimento reduzido | Foco permanece previsível; carregamento e erro são anunciados de forma moderada; nenhum efeito é obrigatório para compreender o estado. |
| AI-C22 | P2 | Cópia da resposta falha por restrição do navegador | Exibir feedback real e alternativa de seleção manual. |

## regras_de_negocio_conflitantes

O requisito não apresenta contradições formais em todos os itens abaixo; a maioria corresponde a tensões de produto ou lacunas que precisam de decisão explícita.

| ID | Tipo | Conflito ou lacuna | Resolução proposta |
|---|---|---|---|
| AI-B01 | Tensão | Apresentação profissional persuasiva × não inventar informação | Priorizar evidências positivas e relevantes, manter limitações materiais; não promover estudo a experiência profissional nem ocultar fato que altere interpretação. |
| AI-B02 | Lacuna | Histórico de conversas × memória do agente | Separar histórico visual de contexto utilizado pelo modelo. Definir retenção e isolamento antes de disponibilizar recuperação entre sessões. |
| AI-B03 | Tensão | Chat público × proteção de dados e capacidade de serviço | Expor apenas conteúdo permitido; autorização e limites no servidor; não expor MCP/Knowledge Service ao usuário público. |
| AI-B04 | Lacuna | Cards e referências × retorno real da API | Tratar apresentação enriquecida como condicional; sem contrato estruturado, usar Markdown e links autorizados. |
| AI-B05 | Tensão | Experiência fluida × respostas de duração variável | Feedback de espera indeterminado e possibilidade de deixar a tela; streaming/cancelamento real somente se suportados. |
| AI-B06 | Lacuna | “Nova conversa” e histórico × política de exclusão | Definir se criar conversa apenas inicia contexto ou também apaga dados. Exclusão deve ter escopo explícito e confirmação real. |
| AI-B07 | Tensão | Dados demonstrativos × credibilidade profissional | Modo demonstrativo identificado e isolado; nunca apresentar mock como informação real ou como resposta do agente integrado. |
| AI-B08 | Lacuna | Adequação a vagas × evidência incompleta | Respostas devem relacionar competências documentadas à vaga, sem declarar contratação, senioridade ou aptidão comprovada sem evidências. |
| AI-B09 | Lacuna | Interface em pt-BR × conteúdo técnico em inglês | Interface e mensagens em português; preservar identificadores, tecnologias, código e nomes próprios. Política de idioma das respostas depende do agente. |
| AI-B10 | Tensão | Resposta Markdown rica × segurança e acessibilidade | Sanitização, semântica e limites de tamanho; nunca habilitar HTML irrestrito para obter fidelidade visual. |

### Critérios de saída do refinamento

- [ ] Confirmar contrato de chat, sessão, resposta e erros da branch de referência.
- [ ] Definir persistência/retencão do histórico e distinção de memória conversacional.
- [ ] Validar limites públicos, segurança de Markdown e políticas de privacidade.
- [ ] Definir UX de espera, timeout, retentativa e cancelamento conforme transporte real.
- [ ] Aprovar estados AI-S01–AI-S23 e cenários AI-C01–AI-C22, marcando os condicionais como fora do MVP se não suportados.

**Recorte inicial recomendado:** chat público com apresentação, sugestões, mensagens, Markdown seguro, isolamento de sessão e feedback de espera/erro. Histórico persistente, cards estruturados, streaming e exclusão remota dependem da validação dos contratos. Esta priorização é proposta para aprovação, não decisão já tomada pelo PO.

```mermaid
graph TD
    %% PROJETO 01 - PORTFOLIO AI
    %% Intelligent Career Assistant
    %% Fonte: 01-refinement-portfolio-ai.md
    %% Cobertura: AI-S01 a AI-S23 e AI-C01 a AI-C22
    %% Fluxo proposto; funcionalidades condicionais dependem do backend pos-ia.
    %% Falta de saldo: não aplicável ao domínio deste projeto.

    %% DEFINICOES DE ESTILO
    classDef error fill:#f96,stroke:#333,stroke-width:2px;
    classDef success fill:#9f6,stroke:#333,stroke-width:2px;
    classDef uiState fill:#e1f5fe,stroke:#01579b,stroke-width:1px;
    classDef process fill:#fff,stroke:#333,stroke-width:1px;
    classDef warning fill:#fff3cd,stroke:#b8860b,stroke-width:2px;
    classDef security fill:#f3e5f5,stroke:#6a1b9a,stroke-width:2px;

    %% 01 - ACESSO E INICIALIZACAO
    subgraph AI_ACCESS["01 - Acesso e inicialização"]
        AI_Start["Acessar Portfolio AI"]
        AI_Start --> AI_LoadPage["Carregar interface"]:::uiState
        AI_LoadPage --> AI_Responsive["Adaptar layout, tema, teclado e acessibilidade"]:::process
        AI_Responsive --> AI_CheckSession{"Sessão existente?"}

        AI_CheckSession -- Não --> AI_CreateSession["Criar identificador de sessão isolado"]
        AI_CheckSession -- Sim --> AI_ValidateSession{"Sessão válida e autorizada?"}

        AI_ValidateSession -- Sim --> AI_Home
        AI_ValidateSession -- Não --> AI_SessionError["UI: Sessão expirada ou acesso não autorizado"]:::error
        AI_SessionError --> AI_ClearProtected["Remover conteúdo protegido da interface"]:::security
        AI_ClearProtected --> AI_CreateSession

        AI_CreateSession --> AI_Home["UI: Apresentação profissional e perguntas sugeridas"]:::uiState
        AI_Home --> AI_HistorySupported{"Histórico suportado pelo backend ou armazenamento local?"}

        AI_HistorySupported -- Não --> AI_InitialEmpty["UI: Empty State - Nova conversa"]:::uiState
        AI_HistorySupported -- Sim --> AI_LoadHistory["UI: Loading do histórico"]:::uiState

        AI_LoadHistory --> AI_HistoryStatus{"Resultado da consulta ao histórico"}

        AI_HistoryStatus -- Erro --> AI_HistoryError["UI: Falha ao carregar histórico"]:::error
        AI_HistoryStatus -- Vazio --> AI_EmptyHistory["UI: Empty State - Nenhuma conversa salva"]:::uiState
        AI_HistoryStatus -- Sucesso --> AI_ShowHistory["UI: Histórico autorizado disponível"]:::success

        AI_HistoryError -- Tentar novamente --> AI_LoadHistory
        AI_HistoryError -- Continuar sem histórico --> AI_InitialEmpty
        AI_EmptyHistory --> AI_InitialEmpty

        AI_ShowHistory --> AI_SelectHistory{"Abrir conversa existente?"}
        AI_SelectHistory -- Não --> AI_CreateSession
        AI_SelectHistory -- Sim --> AI_CheckOwnership{"Conversa pertence à sessão autorizada?"}

        AI_CheckOwnership -- Não --> AI_AccessDenied["UI: Acesso negado sem expor dados de terceiros"]:::error
        AI_AccessDenied --> AI_InitialEmpty
        AI_CheckOwnership -- Sim --> AI_OpenConversation["Carregar conversa selecionada"]:::success

        AI_InitialEmpty --> AI_Composer
        AI_OpenConversation --> AI_Composer
    end

    %% 02 - COMPOSICAO E VALIDACAO
    subgraph AI_INPUT["02 - Composição e validação da pergunta"]
        AI_Composer["UI: Campo de mensagem disponível"]:::uiState

        AI_Composer --> AI_InputMethod{"Forma de interação"}
        AI_InputMethod -- Pergunta sugerida --> AI_FillSuggestion["Preencher pergunta sugerida"]
        AI_InputMethod -- Texto livre --> AI_TypeMessage["Digitar ou colar mensagem"]

        AI_FillSuggestion --> AI_CheckComposition
        AI_TypeMessage --> AI_CheckComposition{"Composição de texto IME em andamento?"}

        AI_CheckComposition -- Sim --> AI_TypeMessage
        AI_CheckComposition -- Não --> AI_CheckInput{"Mensagem válida e dentro dos limites?"}

        AI_CheckInput -- Não --> AI_InputError["UI: Mensagem vazia ou limite excedido"]:::error
        AI_InputError --> AI_PreserveDraft["Preservar rascunho e indicar correção"]
        AI_PreserveDraft --> AI_Composer

        AI_CheckInput -- Sim --> AI_CheckSensitive{"Possível informação pessoal ou sensível detectada?"}
        AI_CheckSensitive -- Sim --> AI_PrivacyWarning["UI: Aviso de privacidade e uso responsável"]:::warning
        AI_PrivacyWarning --> AI_ReviewInput["Revisar mensagem antes de enviar"]
        AI_ReviewInput --> AI_Composer

        AI_CheckSensitive -- Não --> AI_Ready["UI: Envio habilitado"]:::uiState
        AI_Ready --> AI_Send["Enviar pergunta"]
        AI_Send --> AI_CheckDuplicate{"Já existe envio desta mesma interação?"}

        AI_CheckDuplicate -- Sim --> AI_DuplicateBlocked["Impedir envio duplicado"]:::warning
        AI_CheckDuplicate -- Não --> AI_CheckNetwork{"Conexão disponível?"}

        AI_DuplicateBlocked --> AI_Wait
        AI_CheckNetwork -- Não --> AI_Offline["UI: Sem conexão - Preservar pergunta"]:::error
        AI_Offline --> AI_ManualRetry

        AI_CheckNetwork -- Sim --> AI_RequestSession{"Sessão ainda autorizada?"}
        AI_RequestSession -- Não --> AI_SessionError
        AI_RequestSession -- Sim --> AI_Request
    end

    %% 03 - PROCESSAMENTO DO AGENTE
    subgraph AI_PROCESSING["03 - Processamento da pergunta"]
        AI_Request["Enviar solicitação vinculada à conversa e à requisição"]
        AI_Request --> AI_Sending["UI: Enviando mensagem"]:::uiState
        AI_Sending --> AI_Wait["UI: Loading - Preparando a resposta"]:::uiState

        AI_Wait --> AI_Event{"Evento observado durante a espera"}

        AI_Event -- Processamento normal --> AI_Processing["Manter indicador indeterminado"]:::uiState
        AI_Processing --> AI_Event

        AI_Event -- Espera prolongada --> AI_LongWait["UI: Resposta demorando mais que o habitual"]:::warning
        AI_LongWait --> AI_Event

        AI_Event -- Streaming suportado --> AI_Streaming["UI: Resposta parcial ainda não concluída"]:::uiState
        AI_Streaming --> AI_Event

        AI_Event -- Troca de conversa ou nova aba --> AI_Isolate["Isolar requisição e contexto da sessão original"]:::security
        AI_Isolate --> AI_Event

        AI_Event -- Interrupção local --> AI_LocalStop["UI: Usuário deixou de aguardar"]:::warning
        AI_LocalStop --> AI_UnknownExecution["Não presumir cancelamento remoto"]:::warning
        AI_UnknownExecution --> AI_Composer

        AI_Event -- Reload ou fechamento --> AI_RecoverLocal["Restaurar apenas conteúdo efetivamente persistido"]
        AI_RecoverLocal --> AI_RecoveryStatus["UI: Estado da execução anterior desconhecido"]:::warning
        AI_RecoveryStatus --> AI_Composer

        AI_Event -- Resposta ou falha --> AI_APIStatus{"Resultado da solicitação"}
    end

    %% 04 - CAMINHOS INFELIZES
    subgraph AI_ERRORS["04 - Tratamento de falhas"]
        AI_APIStatus -- Bloqueio de política --> AI_PolicyError["UI: Solicitação não permitida - Reformule a pergunta"]:::error
        AI_PolicyError --> AI_Composer

        AI_APIStatus -- Validação do servidor --> AI_ServerValidation["UI: Pergunta rejeitada por validação"]:::error
        AI_ServerValidation --> AI_PreserveDraft

        AI_APIStatus -- Sessão expirada ou acesso negado --> AI_SessionError

        AI_APIStatus -- Limite de utilização --> AI_RateLimit["UI: Limite de utilização atingido"]:::error
        AI_RateLimit --> AI_CheckRetryAfter{"Servidor informou prazo de espera?"}

        AI_CheckRetryAfter -- Sim --> AI_ShowRetryAfter["UI: Informar prazo fornecido pelo servidor"]:::warning
        AI_CheckRetryAfter -- Não --> AI_NoRetryAfter["UI: Informar limitação sem inventar prazo"]:::warning

        AI_ShowRetryAfter --> AI_ManualRetry
        AI_NoRetryAfter --> AI_ManualRetry

        AI_APIStatus -- Falha de rede --> AI_NetworkError["UI: Conexão interrompida"]:::error
        AI_NetworkError --> AI_UnknownResult

        AI_APIStatus -- Timeout --> AI_Timeout["UI: Tempo limite excedido"]:::error
        AI_Timeout --> AI_UnknownResult

        AI_UnknownResult["Preservar pergunta e indicar resultado remoto desconhecido"]:::warning
        AI_UnknownResult --> AI_ManualRetry

        AI_APIStatus -- Serviço indisponível --> AI_ServiceError["UI: Serviço temporariamente indisponível"]:::error
        AI_ServiceError --> AI_ManualRetry

        AI_APIStatus -- Dependência indisponível e falha total --> AI_DependencyError["UI: Não foi possível consultar as informações"]:::error
        AI_DependencyError --> AI_ManualRetry

        AI_APIStatus -- Corpo vazio ou formato inválido --> AI_InvalidResponse["UI: Resposta incompleta ou inválida"]:::error
        AI_InvalidResponse --> AI_ManualRetry

        AI_ManualRetry{"Usuário deseja tentar novamente de forma segura?"}
        AI_ManualRetry -- Sim --> AI_CheckRetryPolicy{"Política de reenvio permite nova tentativa?"}
        AI_ManualRetry -- Não --> AI_Composer

        AI_CheckRetryPolicy -- Não --> AI_RetryBlocked["UI: Nova tentativa ainda indisponível"]:::warning
        AI_RetryBlocked --> AI_Composer
        AI_CheckRetryPolicy -- Sim --> AI_Composer
    end

    %% 05 - VALIDACAO E APRESENTACAO DA RESPOSTA
    subgraph AI_RESPONSE["05 - Resposta e evidências"]
        AI_APIStatus -- Resposta recebida --> AI_CheckCorrelation{"Resposta pertence à conversa e requisição corretas?"}

        AI_CheckCorrelation -- Não --> AI_DiscardLate["Não inserir resposta na conversa incorreta"]:::security
        AI_DiscardLate --> AI_Composer

        AI_CheckCorrelation -- Sim --> AI_CheckResponse{"Resposta válida conforme contrato?"}

        AI_CheckResponse -- Não --> AI_InvalidResponse
        AI_CheckResponse -- Sim --> AI_CheckPolicy{"Conteúdo autorizado para apresentação?"}

        AI_CheckPolicy -- Não --> AI_PolicyError
        AI_CheckPolicy -- Sim --> AI_Sanitize["Sanitizar Markdown, HTML, imagens e links"]:::security

        AI_Sanitize --> AI_CheckSafeRender{"Conteúdo pode ser renderizado com segurança?"}

        AI_CheckSafeRender -- Não --> AI_RenderError["UI: Conteúdo não pôde ser exibido com segurança"]:::error
        AI_RenderError --> AI_Composer

        AI_CheckSafeRender -- Sim --> AI_ResponseType{"Tipo de resposta informado pelo agente"}

        AI_ResponseType -- Sem evidências --> AI_NoEvidence["UI: Informação não documentada - Sugerir perguntas relacionadas"]:::uiState
        AI_ResponseType -- Fora do escopo ou ambígua --> AI_Clarification["UI: Orientação de escopo ou pedido de esclarecimento"]:::uiState
        AI_ResponseType -- Degradação sinalizada --> AI_Degraded["UI: Resposta disponível com limitação informada"]:::warning
        AI_ResponseType -- Resposta válida --> AI_ValidAnswer["Preparar resposta para apresentação"]:::process

        AI_NoEvidence --> AI_AnswerView
        AI_Clarification --> AI_AnswerView
        AI_Degraded --> AI_AnswerView
        AI_ValidAnswer --> AI_CheckContext{"Limitação de contexto sinalizada pelo backend?"}

        AI_CheckContext -- Sim --> AI_ContextWarning["UI: Aviso de contexto limitado"]:::warning
        AI_CheckContext -- Não --> AI_CheckSources

        AI_ContextWarning --> AI_CheckSources{"Referências ou campos estruturados disponíveis?"}

        AI_CheckSources -- Não --> AI_TextOnly["Renderizar texto sem inventar referências ou cards"]
        AI_CheckSources -- Sim --> AI_ShowSources["Renderizar referências e cards autorizados"]

        AI_TextOnly --> AI_AnswerView
        AI_ShowSources --> AI_AnswerView

        AI_AnswerView["UI: Resposta exibida com sucesso"]:::success
        AI_AnswerView --> AI_SemanticView["Preservar categorias, níveis de evidência e limitações materiais"]
        AI_SemanticView --> AI_ReadableView["Adaptar tabelas, código, foco e leitura por teclado"]
        AI_ReadableView --> AI_Actions
    end

    %% 06 - ACOES POS-RESPOSTA
    subgraph AI_ACTIONS["06 - Continuidade da conversa"]
        AI_Actions{"Próxima ação do usuário"}

        AI_Actions -- Nova pergunta --> AI_Composer
        AI_Actions -- Nova conversa --> AI_CreateSession
        AI_Actions -- Trocar conversa --> AI_LoadHistory

        AI_Actions -- Copiar resposta --> AI_Copy["Copiar conteúdo autorizado"]
        AI_Copy --> AI_CopyStatus{"Cópia realizada?"}

        AI_CopyStatus -- Sim --> AI_CopySuccess["UI: Resposta copiada"]:::success
        AI_CopyStatus -- Não --> AI_CopyError["UI: Falha ao copiar - Permitir seleção manual"]:::error

        AI_CopySuccess --> AI_Actions
        AI_CopyError --> AI_Actions

        AI_Actions -- Abrir link --> AI_CheckLink{"Link autorizado e seguro?"}

        AI_CheckLink -- Não --> AI_LinkBlocked["UI: Link indisponível ou bloqueado"]:::error
        AI_CheckLink -- Sim --> AI_OpenLink["Abrir referência externa autorizada"]

        AI_OpenLink --> AI_LinkStatus{"Destino disponível?"}
        AI_LinkStatus -- Não --> AI_LinkUnavailable["UI: Destino indisponível quando identificável"]:::warning
        AI_LinkStatus -- Sim --> AI_LinkSuccess["Referência acessada"]:::success

        AI_LinkBlocked --> AI_Actions
        AI_LinkUnavailable --> AI_Actions
        AI_LinkSuccess --> AI_Actions

        AI_Actions -- Excluir conversa --> AI_DeleteSupported{"Exclusão suportada e autorizada?"}
        AI_DeleteSupported -- Não --> AI_DeleteUnavailable["UI: Operação indisponível"]:::warning
        AI_DeleteUnavailable --> AI_Actions

        AI_DeleteSupported -- Sim --> AI_ConfirmDelete{"Confirmar escopo da exclusão?"}
        AI_ConfirmDelete -- Não --> AI_Actions
        AI_ConfirmDelete -- Sim --> AI_DeleteLoading["UI: Loading - Excluindo conversa"]:::uiState

        AI_DeleteLoading --> AI_DeleteStatus{"Resultado confirmado da exclusão?"}
        AI_DeleteStatus -- Sim --> AI_DeleteSuccess["UI: Conversa removida no escopo confirmado"]:::success
        AI_DeleteStatus -- Não --> AI_DeleteError["UI: Falha ou resultado incerto da exclusão"]:::error

        AI_DeleteSuccess --> AI_LoadHistory
        AI_DeleteError --> AI_LoadHistory

        AI_Actions -- Encerrar --> AI_End["Encerrar interação"]:::success
    end
```
