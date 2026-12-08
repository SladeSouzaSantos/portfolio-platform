# Refinamento de requisitos e edge cases — MCP Portfolio Server

**Produto:** MCP Portfolio Console — Developer Console  
**Etapa:** 01 — Refinamento de requisitos e edge cases  
**Entrada:** `mcp_portfolio_server-console_de_ferramentas/requirements/01-requirements.md` (texto fornecido na conversa)  
**Instrução comum:** `ui-ux/instructions/01-system-instructions-refinement.md` (texto fornecido na conversa)  
**Referência de implementação:** branch `pos-ia` | **Status:** proposta para revisão

> **Escopo e premissas:** análise estática dos requisitos, não inspeção do servidor ou do protocolo implementado na branch. Os nomes de ferramentas fornecidos são exemplos, e sua disponibilidade deverá ser descoberta. Autenticação administrativa, intermediário seguro, persistência de histórico, notificações de atualização, cancelamento e formatos de transporte precisam de confirmação. Não se pressupõe observabilidade distribuída ou RAGAS. Não há implementação, wireframes ou protótipos nesta etapa.

**Legenda:** P0 = bloqueador de segurança ou correção essencial; P1 = necessário à experiência principal; P2 = melhoria complementar. IDs rastreiam requisitos derivados; estados e erros são propostas a mapear para os contratos reais.

## analise_de_risco

### Pontos cegos do requisito

| ID | Prioridade | Risco / ponto cego | Requisito refinado e ação para desenvolvimento |
|---|---|---|---|
| MCP-R01 | P0 | Console administrativo exposto como aplicação pública | Exigir autorização no servidor para descoberta e execução; separar acesso público do Portfolio AI. Não considerar rota oculta ou botão desabilitado como autorização. |
| MCP-R02 | P0 | Configuração de conexão pode permitir acesso arbitrário a hosts e redes internas (SSRF) | Selecionar ambientes e destinos previamente autorizados. Validar URL, redirecionamento e resolução de destino no intermediário. Não oferecer proxy genérico nem acesso arbitrário a localhost ou metadados de infraestrutura. |
| MCP-R03 | P0 | Tokens, credenciais, parâmetros e resultados sensíveis aparecem em histórico, JSON ou logs | Manter segredos no servidor e aplicar minimização/mascaramento antes de enviar dados ao navegador. Definir retenção, exclusão e escopo do histórico. Evitar exportações indiscriminadas. |
| MCP-R04 | P0 | Catálogo descoberto é tratado como autorização para executar qualquer ferramenta | Filtrar ferramentas por política de acesso, revalidar no momento da execução e negar nomes arbitrários. Classificar operações e exigir confirmação quando houver efeito relevante; descrições de ferramenta não são autoridade de segurança. |
| MCP-R05 | P0 | Descrições, schemas ou resultados retornados podem conter conteúdo malicioso | Tratar conteúdo remoto como dado não confiável; renderização textual segura, sem executar HTML, comandos ou scripts. Limitar tamanho e profundidade de JSON e recursos associados. |
| MCP-R06 | P1 | “Conectado” pode ser confundido com processo online, sessão MCP válida ou Knowledge Service disponível | Diferenciar transporte alcançável, inicialização negociada, descoberta pronta e execução funcional. Não exibir verde global quando uma dependência está indisponível. |
| MCP-R07 | P1 | Versão do protocolo, transporte e ciclo de sessão não foram especificados | Confirmar inicialização e capacidades negociadas; preservar identificadores da sessão quando necessários; tratar expiração, incompatibilidade e reconexão conforme implementação. |
| MCP-R08 | P1 | Lista de ferramentas desatualizada durante a utilização | Permitir nova descoberta explícita; identificar mudança de schema e ferramenta removida; não executar silenciosamente parâmetros de versão antiga. Consumir notificações somente se suportadas. |
| MCP-R09 | P1 | Formulário dinâmico não representa corretamente schemas complexos | Validar tipos, campos obrigatórios, enumerações, limites, objetos aninhados, arrays, null e alternativas suportadas. Para schemas não representáveis, fornecer editor JSON seguro e explicar limitação. |
| MCP-R10 | P1 | Divergência entre edição por formulário e JSON | Uma fonte de verdade para os parâmetros; sincronizar modos sem descartar campos ou coerções implícitas. JSON inválido deve manter texto editado e impedir execução. |
| MCP-R11 | P1 | HTTP bem-sucedido pode carregar erro de protocolo ou da ferramenta | Separar falha de transporte, erro JSON-RPC quando aplicável e resultado com erro da ferramenta. Não classificar HTTP 200 isoladamente como sucesso. |
| MCP-R12 | P1 | Timeout/reconexão pode induzir execução duplicada | Correlacionar solicitações e resultados, desabilitar duplo clique e não repetir automaticamente operações de efeito desconhecido. Cancelamento local não garante cancelamento remoto. |
| MCP-R13 | P1 | Resposta muito grande bloqueia editor ou painel | Limitar renderização, expandir sob demanda, virtualizar quando necessário e indicar truncamento real. Não ocultar erro em razão de truncamento. |
| MCP-R14 | P1 | Histórico local mistura ambientes, versões, operadores e ferramentas | Vincular registros ao ambiente, ferramenta e sessão; registrar status e duração observados, sem inferir métricas de servidor. Definir histórico por operador/dispositivo e política de limpeza. |
| MCP-R15 | P1 | Painéis redimensionáveis e editor técnico podem ser inacessíveis | Suportar teclado, rótulos de erros por campo, foco visível, contraste nos dois temas, navegação em tela pequena e alternativa textual aos resultados coloridos. |

### Dependências e decisões em aberto

| Decisão | Informação a confirmar | Consequência para a UI |
|---|---|---|
| Transporte e sessão MCP | Endpoint autorizado, transporte real, negociação de versão, sessões e formatos de mensagens | Cliente/intermediário, conexão, status e reconexão |
| Descoberta | Lista, paginação/cursor se houver, schemas e atualização de ferramentas | Explorer dinâmico, busca, estados vazios e atualização |
| Segurança administrativa | Autenticação, autorização por ferramenta, ambientes permitidos e política de rede | Login ou acesso protegido equivalente, disponibilidade das ações |
| Respostas | Tipos de conteúdo, estrutura de erros, campos sensíveis e limites | Viewer, JSON, visualização formatada e tratamento de erro |
| Execução | Semântica de efeito, idempotência, timeout e cancelamento | Confirmação, concorrência e retentativas |
| Histórico | Armazenamento, prazo, redação de dados sensíveis e escopo | Listagem, limpeza, persistência e exportação |

## mapeamento_de_estados

### Estados de UI necessários

| ID | Área / estado | Gatilho | Comportamento visual e ação disponível |
|---|---|---|---|
| MCP-S01 | Acesso / não autenticado (se aplicável) | Ausência de sessão administrativa | Exibir entrada autorizada; nenhum catálogo ou resultado protegido. |
| MCP-S02 | Acesso / não autorizado | Permissão insuficiente | Negar ação sem revelar ferramenta/resultado restrito; oferecer retorno seguro. |
| MCP-S03 | Conexão / disconnected | Nenhuma sessão válida | Mostrar ambiente permitido e ação “Conectar”; execução indisponível. |
| MCP-S04 | Conexão / connecting | Início de conexão | Indicador de espera; impedir tentativa duplicada. |
| MCP-S05 | Conexão / inicializando | Negociação realmente em andamento | Mostrar inicialização sem antecipar versão ou capabilities. |
| MCP-S06 | Conexão / connected | Sessão negociada ou estado equivalente confirmado | Exibir versão/capacidades retornadas; iniciar descoberta autorizada. |
| MCP-S07 | Conexão / incompatível | Protocolo, transporte ou capacidades incompatíveis | Explicar incompatibilidade; bloquear execução até configuração válida. |
| MCP-S08 | Conexão / erro ou expiração | Rede, timeout, sessão inválida | Exibir estado real; permitir reconexão manual, invalidar catálogo obsoleto quando necessário. |
| MCP-S09 | Explorer / loading | Descoberta em andamento | Skeleton da lista; não apresentar ferramentas de mock como reais. |
| MCP-S10 | Explorer / empty | Descoberta válida sem ferramentas autorizadas | Mensagem específica; não confundir com falha do servidor. |
| MCP-S11 | Explorer / filtro sem resultado | Ferramentas existem, filtro não encontra itens | Mostrar filtros e ação de limpar pesquisa. |
| MCP-S12 | Explorer / sucesso | Ferramentas descobertas | Lista e detalhes vinculados à sessão; sinalizar última atualização observada. |
| MCP-S13 | Explorer / atualização ou erro | Nova descoberta, falha parcial ou mudança de schema | Indicar desatualização; preservar seleção quando válida, revalidar antes de executar. |
| MCP-S14 | Playground / sem seleção | Nenhuma ferramenta escolhida | Orientar seleção; editor e execução indisponíveis. |
| MCP-S15 | Playground / parâmetros válidos | Schema satisfeito | Execução habilitada apenas se acesso e sessão válidos; não exigir campos opcionais sem motivo. |
| MCP-S16 | Playground / parâmetros inválidos | JSON malformado ou violação de schema | Erro por campo/caminho; manter edição, impedir execução. |
| MCP-S17 | Playground / schema não representável | Formulário não suporta recurso do schema | Fallback para JSON quando validação suficiente; caso contrário, bloquear execução e explicar limitação. |
| MCP-S18 | Playground / confirmação (condicional) | Operação exige confirmação | Mostrar ferramenta, ambiente e escopo; confirmar ou cancelar antes do envio. |
| MCP-S19 | Execução / loading | Solicitação enviada | Associar chamada ao ambiente e ferramenta; impedir duplicação. Tempo mostrado é medido pelo cliente. |
| MCP-S20 | Execução / success | Resultado válido e sem erro semântico | Mostrar JSON e formato compatível com conteúdo real. |
| MCP-S21 | Execução / empty result | Consulta válida sem registros | Exibir resultado vazio com status de sucesso e sugestões de ajuste. |
| MCP-S22 | Execução / tool error | Ferramenta informa erro | Mostrar falha de execução, mesmo com HTTP 200; erro sanitizado. |
| MCP-S23 | Execução / tool not found | Ferramenta deixou de existir ou não está acessível | Atualizar catálogo autorizado e preservar rascunho sem executar outra ferramenta automaticamente. |
| MCP-S24 | Execução / erro de protocolo, rede ou servidor | Resposta inválida, desconexão ou falha identificada | Identificar categoria quando possível; não misturar erro de transporte com erro de domínio. |
| MCP-S25 | Execução / timeout ou interrupção | Prazo excedido ou usuário deixa de aguardar | Marcar resultado desconhecido se necessário; não afirmar que operação remota foi cancelada. |
| MCP-S26 | Resultado / conteúdo grande ou desconhecido | Tamanho excede capacidade do viewer ou formato sem suporte | Mostrar resumo/truncamento identificado ou representação segura; não executar conteúdo. |
| MCP-S27 | Histórico / loading, empty, success | Consulta de registros locais permitidos | Lista por ambiente e ferramenta; empty explícito, sem registros fictícios. |
| MCP-S28 | Histórico / error ou limpeza | Falha de leitura/gravação/remoção | Feedback claro; limpeza com escopo e confirmação, sem afetar registros remotos não suportados. |
| MCP-S29 | Configurações / alterações pendentes | Troca de ambiente ou preferências não aplicadas | Confirmar alterações de conexão; invalidar sessão anterior se necessário. |
| MCP-S30 | Cópia / success ou error | Solicitação de copiar conteúdo permitido | Feedback real, conteúdo redigido quando necessário e alternativa manual. |

### Transições essenciais

- Desconectado → conexão → inicialização → descoberta → catálogo pronto → execução → sucesso/empty/erro.
- A troca de ambiente invalida o vínculo com o catálogo anterior; uma resposta tardia nunca deve aparecer como resultado do novo ambiente.
- O status HTTP, o status de protocolo e o resultado da ferramenta são independentes. A UI deve preservar a distinção.
- Uma falha de reconexão ou de descoberta não autoriza execução com informação obsoleta.

## cenarios_ocultos

### Caminhos infelizes e critérios observáveis

| ID | Prioridade | Cenário / edge case | Comportamento esperado (critério de aceitação candidato) |
|---|---|---|---|
| MCP-C01 | P0 | Operador não autorizado tenta acessar diretamente o console ou a execução | Servidor nega acesso; nenhuma ferramenta, credencial ou resultado protegido é entregue. |
| MCP-C02 | P0 | Configuração aponta para IP privado não permitido, URL maliciosa ou redirecionamento | Intermediário rejeita destino fora da política; não realiza conexão arbitrária. |
| MCP-C03 | P0 | Usuário altera nome de ferramenta no JSON para contornar a lista | Backend revalida autorização e existência; nenhuma execução não permitida. |
| MCP-C04 | P0 | Descrição remota contém HTML, instruções de execução ou tentativa de injeção | Exibir como dados sanitizados; nenhuma execução de código ou ação automática. |
| MCP-C05 | P0 | Resultado contém dados privados, credencial ou campos não autorizados | Filtragem/redação antes do navegador; histórico e cópia não restauram conteúdo restrito. |
| MCP-C06 | P1 | Servidor responde, mas versão do protocolo é incompatível | Conexão não é apresentada como pronta; ação de execução permanece bloqueada. |
| MCP-C07 | P1 | Inicialização funciona, mas descoberta falha | Diferenciar sessão ativa de catálogo indisponível; permitir repetir descoberta sem confundir com conexão completa. |
| MCP-C08 | P1 | Descoberta retorna zero ferramentas | Estado vazio válido; explicar ausência de ferramentas disponíveis, sem erro genérico. |
| MCP-C09 | P1 | Catálogo contém múltiplas páginas, se suportado | Consumir paginação/cursor corretamente e não mostrar total parcial como total definitivo. |
| MCP-C10 | P1 | Ferramenta removida ou schema atualizado enquanto editor está aberto | Revalidar seleção e parâmetros; avisar mudança e impedir execução inválida. |
| MCP-C11 | P1 | Campo obrigatório ausente, tipo errado, enum inválido ou número fora dos limites | Destacar caminho do campo; impedir envio inválido no cliente e revalidar no servidor. |
| MCP-C12 | P1 | Campo opcional omitido versus explicitamente null, vazio ou zero | Preservar semântica do schema; não substituir automaticamente valores válidos ou ausências. |
| MCP-C13 | P1 | JSON inclui objetos aninhados, arrays ou campos desconhecidos | Validar conforme schema real; não perder campos permitidos ao alternar modos. |
| MCP-C14 | P1 | Schema não possui representação adequada por formulário | Fallback JSON seguro com indicação de limitação; não gerar formulário enganoso. |
| MCP-C15 | P1 | Usuário alterna formulário/JSON com JSON inválido | Manter rascunho e indicar erro; não descartar conteúdo silenciosamente. |
| MCP-C16 | P1 | HTTP 200 com erro de protocolo ou `isError` da ferramenta, quando presente | Status de falha no painel e no histórico; não incrementar contador de sucessos. |
| MCP-C17 | P1 | Ferramenta responde sem registros | Renderizar empty result como sucesso de execução; não mostrar falha. |
| MCP-C18 | P1 | Knowledge Service indisponível durante chamada | Mostrar erro de dependência somente se identificável; não gerar resposta mock em substituição. |
| MCP-C19 | P1 | Clique duplo, duas abas ou chamadas concorrentes | Correlacionar respostas individualmente; impedir duplicação acidental na mesma interação. |
| MCP-C20 | P1 | Timeout depois de solicitação enviada | Não concluir que execução não ocorreu; oferecer recuperação explícita e segura conforme efeito da operação. |
| MCP-C21 | P1 | Usuário muda ambiente durante execução | Resposta antiga não altera painel da sessão nova; histórico preserva ambiente original. |
| MCP-C22 | P1 | Sessão expira e reconexão é necessária | Revalidar autenticação, protocolo e catálogo; não reenviar chamada automaticamente. |
| MCP-C23 | P1 | Resultado contém JSON enorme, texto longo ou formato não reconhecido | Interface continua responsiva; indicar limites/truncamento, oferecer somente visualização segura suportada. |
| MCP-C24 | P1 | Armazenamento local cheio, desabilitado ou histórico corrompido | Informar que registro não foi salvo; execução real e histórico são estados independentes. |
| MCP-C25 | P1 | Usuário utiliza teclado, zoom ou leitor de tela | Todos os controles essenciais acessíveis; editor e painéis possuem alternativa navegável. |
| MCP-C26 | P2 | Usuário copia JSON ou tenta limpar histórico | Feedback real; confirmação do escopo de limpeza e cópia apenas de conteúdo permitido. |

## regras_de_negocio_conflitantes

O requisito apresenta principalmente tensões de segurança e lacunas de contrato, não necessariamente contradições formais.

| ID | Tipo | Conflito ou lacuna | Resolução proposta |
|---|---|---|---|
| MCP-B01 | Tensão | Configuração de conexão flexível × não expor endpoints internos | Seleção de ambientes autorizados através de intermediário seguro; nenhum proxy aberto. Destinos arbitrários ficam fora do escopo inicial. |
| MCP-B02 | Tensão | Ferramentas descobertas dinamicamente × execução restrita | Descoberta filtrada e autorização no momento de executar. Lista retornada não substitui política de acesso. |
| MCP-B03 | Lacuna | “Conectado” × protocolo negociado e serviço dependente funcional | Definir estados independentes; mostrar somente informações observadas. |
| MCP-B04 | Lacuna | Lista de ferramentas de exemplo × catálogo real | Exemplos restritos a mock identificado; integração usa descoberta e schemas retornados. |
| MCP-B05 | Tensão | Formulário automático × diversidade de JSON Schema | Suportar subconjunto declarado, com fallback JSON validado; impedir execução quando não há validação suficiente. |
| MCP-B06 | Tensão | JSON completo e histórico × segurança e privacidade | Exibir somente resultado autorizado; redação, retenção limitada e segregação por ambiente/operador. |
| MCP-B07 | Lacuna | Timeout e reconexão × efeito das ferramentas | Classificar operações; não repetir automaticamente chamadas de resultado incerto. Cancelamento só confirmado quando suportado. |
| MCP-B08 | Tensão | Execução bem-sucedida no HTTP × erro da ferramenta | Sucesso exige interpretação do resultado/protocolo, além do transporte. |
| MCP-B09 | Tensão | Dashboard técnico × proibição de métricas fictícias | Mostrar medições do cliente e dados efetivamente fornecidos; não inferir CPU, memória, uptime, traces ou disponibilidade global. |
| MCP-B10 | Lacuna | Histórico local × expectativa de auditoria centralizada | Histórico é conveniência local, não trilha de auditoria oficial; auditoria depende de suporte real e política de segurança. |
| MCP-B11 | Tensão | Interface em pt-BR × nomenclatura do protocolo | Traduzir UI e mensagens, preservar nomes de ferramentas, campos JSON e identificadores técnicos. |

### Critérios de saída do refinamento

- [ ] Confirmar mecanismo de conexão, descoberta e execução na branch de referência.
- [ ] Definir isolamento administrativo, ambientes permitidos e proteção de credenciais.
- [ ] Validar formatos de resultado e erros em transporte, protocolo e ferramenta.
- [ ] Definir suporte de schemas, limites de renderização e política de histórico.
- [ ] Aprovar estados MCP-S01–MCP-S30 e cenários MCP-C01–MCP-C26, excluindo ou sinalizando recursos condicionais.

**Recorte inicial recomendado:** conexão protegida a ambiente autorizado, descoberta de ferramentas, inspeção de schema, parâmetros validados, execução autorizada e visualização segura de resultados. Histórico avançado, notificações e cancelamento remoto ficam condicionados a contrato e prioridade. A classificação de operações e o controle de acesso são bloqueadores, não melhorias opcionais.

```mermaid
graph TD
    %% PROJETO 02 - MCP PORTFOLIO SERVER
    %% Developer Console
    %% Fonte: 01-refinement-mcp-portfolio-server.md
    %% Cobertura: MCP-S01 a MCP-S30 e MCP-C01 a MCP-C26
    %% Fluxo proposto; transporte, autenticação e operações condicionais dependem do backend pos-ia.
    %% Falta de saldo: não aplicável ao domínio deste projeto.

    %% DEFINICOES DE ESTILO
    classDef error fill:#f96,stroke:#333,stroke-width:2px;
    classDef success fill:#9f6,stroke:#333,stroke-width:2px;
    classDef uiState fill:#e1f5fe,stroke:#01579b,stroke-width:1px;
    classDef process fill:#fff,stroke:#333,stroke-width:1px;
    classDef warning fill:#fff3cd,stroke:#b8860b,stroke-width:2px;
    classDef security fill:#f3e5f5,stroke:#6a1b9a,stroke-width:2px;

    %% 01 - AUTENTICACAO E AUTORIZACAO
    subgraph MCP_ACCESS["01 - Acesso administrativo"]
        MCP_Start["Acessar MCP Portfolio Console"]
        MCP_Start --> MCP_LoadPage["UI: Loading da aplicação"]:::uiState
        MCP_LoadPage --> MCP_CheckAuth{"Sessão administrativa válida?"}

        MCP_CheckAuth -- Não --> MCP_Login["UI: Entrada administrativa autorizada"]:::uiState
        MCP_Login --> MCP_AuthResult{"Autenticação aprovada?"}

        MCP_AuthResult -- Não --> MCP_LoginError["UI: Falha de autenticação"]:::error
        MCP_LoginError --> MCP_Login

        MCP_AuthResult -- Sim --> MCP_CheckPermission
        MCP_CheckAuth -- Sim --> MCP_CheckPermission{"Permissão de acesso ao console?"}

        MCP_CheckPermission -- Não --> MCP_Unauthorized["UI: Acesso não autorizado"]:::error
        MCP_Unauthorized --> MCP_ProtectData["Não entregar ferramentas, credenciais ou resultados"]:::security
        MCP_ProtectData --> MCP_Login

        MCP_CheckPermission -- Sim --> MCP_Overview["UI: Overview - Console administrativo"]:::success
        MCP_Overview --> MCP_Responsive["Adaptar painéis, teclado, zoom e leitores de tela"]
        MCP_Responsive --> MCP_Disconnected
    end

    %% 02 - CONEXAO E NEGOCIACAO DO PROTOCOLO
    subgraph MCP_CONNECTION["02 - Conexão com o servidor MCP"]
        MCP_Disconnected["UI: Disconnected - Execução indisponível"]:::uiState
        MCP_Disconnected --> MCP_SelectEnvironment["Selecionar ambiente autorizado"]
        MCP_SelectEnvironment --> MCP_ValidateDestination{"Destino aprovado pela política do servidor?"}

        MCP_ValidateDestination -- Não --> MCP_SSRFBlocked["UI: Destino ou redirecionamento não permitido"]:::error
        MCP_SSRFBlocked --> MCP_SelectEnvironment

        MCP_ValidateDestination -- Sim --> MCP_Connect["Solicitar conexão por intermediário autorizado"]
        MCP_Connect --> MCP_Connecting["UI: Connecting - Bloquear conexão duplicada"]:::uiState
        MCP_Connecting --> MCP_ConnectionResult{"Resultado da conexão"}

        MCP_ConnectionResult -- Rede indisponível --> MCP_ConnectionError["UI: Falha de conexão"]:::error
        MCP_ConnectionResult -- Timeout --> MCP_ConnectionTimeout["UI: Tempo limite de conexão excedido"]:::error
        MCP_ConnectionResult -- Acesso negado --> MCP_Unauthorized

        MCP_ConnectionError --> MCP_Disconnected
        MCP_ConnectionTimeout --> MCP_Disconnected

        MCP_ConnectionResult -- Transporte disponível --> MCP_Initialize["Inicializar sessão MCP"]
        MCP_Initialize --> MCP_Initializing["UI: Negociando protocolo"]:::uiState
        MCP_Initializing --> MCP_ProtocolCheck{"Versão, transporte e capabilities compatíveis?"}

        MCP_ProtocolCheck -- Não --> MCP_Incompatible["UI: Protocolo ou capabilities incompatíveis"]:::error
        MCP_Incompatible --> MCP_Disconnected

        MCP_ProtocolCheck -- Falha na inicialização --> MCP_InitializationError["UI: Erro de inicialização ou protocolo"]:::error
        MCP_InitializationError --> MCP_Disconnected

        MCP_ProtocolCheck -- Sim --> MCP_Connected["UI: Connected - Sessão negociada"]:::success
        MCP_Connected --> MCP_ShowCapabilities["Exibir versão e capabilities efetivamente retornadas"]
        MCP_ShowCapabilities --> MCP_Discover
    end

    %% 03 - DESCOBERTA DE FERRAMENTAS
    subgraph MCP_DISCOVERY["03 - Tools Explorer"]
        MCP_Discover["Solicitar descoberta autorizada de ferramentas"]
        MCP_Discover --> MCP_DiscoveryLoading["UI: Loading Skeleton do catálogo"]:::uiState
        MCP_DiscoveryLoading --> MCP_DiscoveryResult{"Resultado da descoberta"}

        MCP_DiscoveryResult -- Sessão expirada --> MCP_Expired
        MCP_DiscoveryResult -- Erro de descoberta --> MCP_DiscoveryError["UI: Sessão ativa, catálogo indisponível"]:::error
        MCP_DiscoveryError --> MCP_DiscoveryRetry{"Repetir descoberta?"}

        MCP_DiscoveryRetry -- Sim --> MCP_Discover
        MCP_DiscoveryRetry -- Não --> MCP_Disconnected

        MCP_DiscoveryResult -- Resposta válida --> MCP_CheckCursor{"Existem páginas adicionais suportadas?"}

        MCP_CheckCursor -- Sim --> MCP_FetchNext["Carregar próxima página do catálogo"]
        MCP_FetchNext --> MCP_NextResult{"Página carregada com sucesso?"}

        MCP_NextResult -- Não --> MCP_PartialCatalog["UI: Catálogo parcial ou desatualizado"]:::warning
        MCP_PartialCatalog --> MCP_Discover

        MCP_NextResult -- Sim --> MCP_CheckCursor

        MCP_CheckCursor -- Não --> MCP_FilterAuthorized["Filtrar ferramentas conforme autorização real"]:::security
        MCP_FilterAuthorized --> MCP_SanitizeCatalog["Sanitizar descrições e schemas recebidos"]:::security
        MCP_SanitizeCatalog --> MCP_HasTools{"Existem ferramentas autorizadas?"}

        MCP_HasTools -- Não --> MCP_EmptyTools["UI: Empty State - Nenhuma ferramenta disponível"]:::uiState
        MCP_EmptyTools -- Atualizar --> MCP_Discover
        MCP_EmptyTools -- Desconectar --> MCP_Disconnected

        MCP_HasTools -- Sim --> MCP_ToolList["UI: Tools Explorer disponível"]:::success
        MCP_ToolList --> MCP_SearchTools["Pesquisar ou filtrar ferramentas"]
        MCP_SearchTools --> MCP_SearchResult{"Há ferramentas correspondentes?"}

        MCP_SearchResult -- Não --> MCP_EmptyFilter["UI: Empty State - Nenhum resultado para os filtros"]:::uiState
        MCP_EmptyFilter --> MCP_ClearFilter["Limpar ou modificar filtros"]
        MCP_ClearFilter --> MCP_SearchTools

        MCP_SearchResult -- Sim --> MCP_Selection{"Ferramenta selecionada?"}

        MCP_Selection -- Não --> MCP_NoSelection["UI: Playground vazio - Selecione uma ferramenta"]:::uiState
        MCP_NoSelection --> MCP_ToolList

        MCP_Selection -- Sim --> MCP_ReadSchema["Inspecionar descrição, parâmetros e JSON Schema"]
        MCP_ReadSchema --> MCP_SchemaChanged{"Ferramenta removida ou schema alterado?"}

        MCP_SchemaChanged -- Sim --> MCP_StaleTool["UI: Ferramenta ou schema desatualizado"]:::warning
        MCP_StaleTool --> MCP_PreserveToolDraft["Preservar rascunho e invalidar execução"]
        MCP_PreserveToolDraft --> MCP_Discover

        MCP_SchemaChanged -- Não --> MCP_CheckForm
    end

    %% 04 - CONFIGURACAO E VALIDACAO DOS PARAMETROS
    subgraph MCP_PLAYGROUND["04 - Playground de ferramentas"]
        MCP_CheckForm{"Schema pode ser representado pelo formulário?"}

        MCP_CheckForm -- Sim --> MCP_FormEditor["UI: Formulário dinâmico baseado no schema"]:::uiState
        MCP_CheckForm -- Não --> MCP_UnsupportedSchema["UI: Formulário não suporta este schema"]:::warning

        MCP_UnsupportedSchema --> MCP_CheckJSONSupport{"Editor JSON permite validação adequada?"}

        MCP_CheckJSONSupport -- Não --> MCP_SchemaBlocked["UI: Execução bloqueada por schema não suportado"]:::error
        MCP_SchemaBlocked --> MCP_ToolList

        MCP_CheckJSONSupport -- Sim --> MCP_JSONEditor["UI: Editor JSON acessível"]:::uiState

        MCP_FormEditor --> MCP_EditParams["Preencher parâmetros da ferramenta"]
        MCP_JSONEditor --> MCP_EditParams

        MCP_EditParams --> MCP_ChangeMode{"Alternar formulário ou JSON?"}

        MCP_ChangeMode -- Sim --> MCP_CanConvert{"Conversão preserva todos os valores e campos?"}

        MCP_CanConvert -- Não --> MCP_ConversionError["UI: JSON inválido ou conversão incompatível"]:::error
        MCP_ConversionError --> MCP_KeepDraft["Preservar texto original sem descartar campos"]
        MCP_KeepDraft --> MCP_EditParams

        MCP_CanConvert -- Sim --> MCP_SyncEditors["Sincronizar editores com uma fonte de verdade"]
        MCP_SyncEditors --> MCP_EditParams

        MCP_ChangeMode -- Não --> MCP_ValidateJSON{"JSON sintaticamente válido?"}

        MCP_ValidateJSON -- Não --> MCP_JSONError["UI: Erro de sintaxe JSON"]:::error
        MCP_JSONError --> MCP_KeepDraft

        MCP_ValidateJSON -- Sim --> MCP_ValidateSchema{"Parâmetros satisfazem o schema?"}

        MCP_ValidateSchema -- Não --> MCP_ParameterError["UI: Invalid Parameters - Destacar campos e caminhos"]:::error
        MCP_ParameterError --> MCP_EditParams

        MCP_ValidateSchema -- Sim --> MCP_PreserveSemantics["Preservar arrays, objetos, null, zero e campos omitidos"]
        MCP_PreserveSemantics --> MCP_Ready["UI: Parâmetros válidos"]:::success
        MCP_Ready --> MCP_Execute["Solicitar execução da ferramenta"]
        MCP_Execute --> MCP_ValidateAccess{"Sessão e autorização continuam válidas?"}

        MCP_ValidateAccess -- Não --> MCP_Expired
        MCP_ValidateAccess -- Sim --> MCP_ValidateTool{"Ferramenta ainda existe e está autorizada?"}

        MCP_ValidateTool -- Não --> MCP_ToolNotFound["UI: Tool Not Found ou acesso negado"]:::error
        MCP_ToolNotFound --> MCP_Discover

        MCP_ValidateTool -- Sim --> MCP_ServerValidation{"Servidor confirma parâmetros e política de execução?"}

        MCP_ServerValidation -- Não --> MCP_ServerValidationError["UI: Parâmetros ou operação rejeitados"]:::error
        MCP_ServerValidationError --> MCP_EditParams

        MCP_ServerValidation -- Sim --> MCP_ConfirmRequired{"Operação requer confirmação?"}

        MCP_ConfirmRequired -- Sim --> MCP_ConfirmExecution{"Confirmar ferramenta, ambiente e efeitos?"}
        MCP_ConfirmExecution -- Não --> MCP_EditParams
        MCP_ConfirmExecution -- Sim --> MCP_CheckDuplicate

        MCP_ConfirmRequired -- Não --> MCP_CheckDuplicate{"Solicitação duplicada nesta interação?"}

        MCP_CheckDuplicate -- Sim --> MCP_DuplicateBlocked["UI: Execução já em andamento"]:::warning
        MCP_DuplicateBlocked --> MCP_ExecutionLoading

        MCP_CheckDuplicate -- Não --> MCP_SendExecution
    end

    %% 05 - EXECUCAO CONTROLADA
    subgraph MCP_EXECUTION["05 - Execução e processamento"]
        MCP_SendExecution["Executar ferramenta autorizada e correlacionar requisição"]
        MCP_SendExecution --> MCP_ExecutionLoading["UI: Loading - Executando ferramenta"]:::uiState

        MCP_ExecutionLoading --> MCP_ExecutionEvent{"Evento durante a execução"}

        MCP_ExecutionEvent -- Aguardando --> MCP_ExecutionLoading

        MCP_ExecutionEvent -- Troca de ambiente --> MCP_ChangeEnvironment["Isolar execução no ambiente original"]
        MCP_ChangeEnvironment --> MCP_ExecutionEvent

        MCP_ExecutionEvent -- Interrupção local --> MCP_LocalStop["UI: Espera interrompida localmente"]:::warning
        MCP_LocalStop --> MCP_UnknownResult

        MCP_ExecutionEvent -- Sessão expirada --> MCP_Expired
        MCP_ExecutionEvent -- Timeout --> MCP_Timeout["UI: Timeout - Execução não confirmada"]:::error
        MCP_Timeout --> MCP_UnknownResult

        MCP_ExecutionEvent -- Resposta recebida ou falha --> MCP_TransportStatus{"Resultado do transporte"}

        MCP_TransportStatus -- Falha de rede --> MCP_NetworkError["UI: Conexão interrompida"]:::error
        MCP_NetworkError --> MCP_UnknownResult

        MCP_TransportStatus -- Erro de autenticação ou autorização --> MCP_Unauthorized

        MCP_TransportStatus -- Limitação de uso --> MCP_RateLimit["UI: Limite de requisições - Respeitar prazo informado"]:::error
        MCP_RateLimit --> MCP_RecordFailure

        MCP_TransportStatus -- Falha do servidor --> MCP_ServerError["UI: Server Error"]:::error
        MCP_ServerError --> MCP_RecordFailure

        MCP_TransportStatus -- Dependência indisponível identificada --> MCP_DependencyError["UI: Portfolio Knowledge Service indisponível"]:::error
        MCP_DependencyError --> MCP_RecordFailure

        MCP_TransportStatus -- Resposta recebida --> MCP_CheckProtocol{"Resposta MCP ou JSON-RPC válida?"}

        MCP_CheckProtocol -- Não --> MCP_ProtocolError["UI: Erro de protocolo ou formato inválido"]:::error
        MCP_ProtocolError --> MCP_RecordFailure

        MCP_CheckProtocol -- Sim --> MCP_CheckRPCError{"Resposta contém erro de protocolo?"}

        MCP_CheckRPCError -- Sim --> MCP_RPCError["UI: Falha JSON-RPC - Exibir mensagem sanitizada"]:::error
        MCP_RPCError --> MCP_RecordFailure

        MCP_CheckRPCError -- Não --> MCP_CheckToolError{"Ferramenta informou erro semântico ou isError?"}

        MCP_CheckToolError -- Sim --> MCP_ToolError["UI: Tool Error - Mesmo com HTTP 200"]:::error
        MCP_ToolError --> MCP_RecordFailure

        MCP_CheckToolError -- Não --> MCP_CheckCorrelation{"Resposta pertence à execução e ao ambiente corretos?"}

        MCP_CheckCorrelation -- Não --> MCP_IsolateResponse["Não inserir resultado na sessão incorreta"]:::security
        MCP_IsolateResponse --> MCP_RecordOriginal["Associar resultado autorizado à execução original"]
        MCP_RecordOriginal --> MCP_HistoryMenu

        MCP_CheckCorrelation -- Sim --> MCP_CheckVisibility["Filtrar segredos e conteúdo restrito antes do navegador"]:::security
        MCP_CheckVisibility --> MCP_CheckSafeData{"Resultado pode ser apresentado com segurança?"}

        MCP_CheckSafeData -- Não --> MCP_UnsafeResult["UI: Resultado bloqueado por segurança"]:::error
        MCP_UnsafeResult --> MCP_RecordFailure

        MCP_CheckSafeData -- Sim --> MCP_CheckEmpty{"Consulta válida sem registros?"}

        MCP_CheckEmpty -- Sim --> MCP_EmptyResult["UI: Empty Result - Consulta executada sem registros"]:::success
        MCP_EmptyResult --> MCP_RecordSuccess

        MCP_CheckEmpty -- Não --> MCP_CheckSize{"Conteúdo grande ou formato não suportado?"}

        MCP_CheckSize -- Sim --> MCP_LimitedViewer["UI: Visualização limitada ou truncamento identificado"]:::warning
        MCP_CheckSize -- Não --> MCP_ShowResult["UI: Resultado JSON ou formatado"]:::success

        MCP_LimitedViewer --> MCP_RecordSuccess
        MCP_ShowResult --> MCP_RecordSuccess

        MCP_UnknownResult["UI: Resultado remoto desconhecido - Não reenviar automaticamente"]:::warning
        MCP_UnknownResult --> MCP_RecordUnknown
    end

    %% 06 - HISTORICO E RESULTADOS
    subgraph MCP_HISTORY["06 - Execution History e ações"]
        MCP_RecordSuccess["Registrar sucesso e duração observada, se permitido"]:::success
        MCP_RecordFailure["Registrar falha sem expor dados sensíveis"]:::error
        MCP_RecordUnknown["Registrar execução com resultado desconhecido"]:::warning

        MCP_RecordSuccess --> MCP_SaveHistory
        MCP_RecordFailure --> MCP_SaveHistory
        MCP_RecordUnknown --> MCP_SaveHistory

        MCP_SaveHistory{"Persistência local autorizada e disponível?"}

        MCP_SaveHistory -- Não --> MCP_HistoryStorageError["UI: Histórico não salvo ou indisponível"]:::warning
        MCP_SaveHistory -- Sim --> MCP_HistorySaved["Histórico associado ao ambiente e ferramenta"]:::success

        MCP_HistoryStorageError --> MCP_PostActions
        MCP_HistorySaved --> MCP_PostActions

        MCP_PostActions{"Próxima ação"}

        MCP_PostActions -- Ajustar parâmetros --> MCP_EditParams
        MCP_PostActions -- Selecionar outra ferramenta --> MCP_ToolList
        MCP_PostActions -- Atualizar catálogo --> MCP_Discover

        MCP_PostActions -- Nova tentativa --> MCP_RetryCheck{"Nova execução é segura e autorizada?"}

        MCP_RetryCheck -- Não --> MCP_RetryBlocked["UI: Verificar execução anterior antes de repetir"]:::warning
        MCP_RetryBlocked --> MCP_PostActions
        MCP_RetryCheck -- Sim --> MCP_EditParams

        MCP_PostActions -- Copiar resultado --> MCP_CopyAllowed{"Conteúdo autorizado para cópia?"}

        MCP_CopyAllowed -- Não --> MCP_CopyBlocked["UI: Cópia não permitida"]:::error
        MCP_CopyAllowed -- Sim --> MCP_Copy["Copiar conteúdo sanitizado"]

        MCP_Copy --> MCP_CopyResult{"Cópia realizada?"}

        MCP_CopyResult -- Sim --> MCP_CopySuccess["UI: Conteúdo copiado"]:::success
        MCP_CopyResult -- Não --> MCP_CopyError["UI: Falha ao copiar - Seleção manual disponível"]:::error

        MCP_CopyBlocked --> MCP_PostActions
        MCP_CopySuccess --> MCP_PostActions
        MCP_CopyError --> MCP_PostActions

        MCP_PostActions -- Consultar histórico --> MCP_HistoryMenu["UI: Loading do histórico"]:::uiState
        MCP_HistoryMenu --> MCP_HistoryResult{"Resultado da leitura"}

        MCP_HistoryResult -- Vazio --> MCP_EmptyHistory["UI: Empty State - Nenhuma execução registrada"]:::uiState
        MCP_HistoryResult -- Erro --> MCP_HistoryError["UI: Histórico corrompido ou indisponível"]:::error
        MCP_HistoryResult -- Sucesso --> MCP_HistoryList["UI: Execuções por ambiente e ferramenta"]:::success

        MCP_EmptyHistory --> MCP_PostActions
        MCP_HistoryError --> MCP_PostActions
        MCP_HistoryList --> MCP_ClearHistory{"Solicitar limpeza do histórico?"}

        MCP_ClearHistory -- Não --> MCP_PostActions
        MCP_ClearHistory -- Sim --> MCP_ConfirmClear{"Confirmar escopo da limpeza local?"}

        MCP_ConfirmClear -- Não --> MCP_HistoryList
        MCP_ConfirmClear -- Sim --> MCP_ClearLoading["UI: Loading - Limpando histórico local"]:::uiState

        MCP_ClearLoading --> MCP_ClearStatus{"Limpeza confirmada?"}
        MCP_ClearStatus -- Não --> MCP_ClearError["UI: Falha ao limpar histórico"]:::error
        MCP_ClearStatus -- Sim --> MCP_ClearSuccess["UI: Histórico local removido"]:::success

        MCP_ClearError --> MCP_HistoryList
        MCP_ClearSuccess --> MCP_HistoryMenu
    end

    %% 07 - CONFIGURACOES E RECONEXAO
    subgraph MCP_SETTINGS["07 - Configurações e ciclo de sessão"]
        MCP_PostActions -- Configurações --> MCP_Settings["UI: Ambiente e preferências"]
        MCP_Settings --> MCP_SettingsChanged{"Alterações de conexão pendentes?"}

        MCP_SettingsChanged -- Não --> MCP_PostActions
        MCP_SettingsChanged -- Sim --> MCP_ConfirmSettings{"Confirmar mudança de ambiente?"}

        MCP_ConfirmSettings -- Não --> MCP_Settings
        MCP_ConfirmSettings -- Sim --> MCP_InvalidateSession["Invalidar sessão e catálogo anteriores"]
        MCP_InvalidateSession --> MCP_Disconnected

        MCP_Expired["UI: Sessão expirada ou inválida"]:::error
        MCP_Expired --> MCP_ClearSession["Proteger resultados e invalidar catálogo obsoleto"]:::security
        MCP_ClearSession --> MCP_Reconnect{"Reconectar?"}

        MCP_Reconnect -- Não --> MCP_Disconnected
        MCP_Reconnect -- Sim --> MCP_CheckAuth

        MCP_PostActions -- Desconectar --> MCP_Disconnect["Encerrar sessão conforme transporte suportado"]
        MCP_Disconnect --> MCP_Disconnected

        MCP_PostActions -- Encerrar --> MCP_End["Encerrar console administrativo"]:::success
    end
```
