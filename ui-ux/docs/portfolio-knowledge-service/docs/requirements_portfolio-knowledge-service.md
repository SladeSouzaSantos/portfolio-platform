# Refinamento de requisitos e edge cases — Portfolio Knowledge Service

**Produto:** Portfolio Knowledge Studio — Knowledge Management Platform  
**Etapa:** 01 — Refinamento de requisitos e edge cases  
**Entrada:** `portfolio_knowledge_service-gestão_da_base_de_conhecimento/requirements/01-requirements.md` (texto fornecido na conversa)  
**Instrução comum:** `ui-ux/instructions/01-system-instructions-refinement.md` (texto fornecido na conversa)  
**Referência de implementação:** branch `pos-ia` | **Status:** proposta para revisão

> **Escopo e premissas:** análise estática dos requisitos fornecidos, não auditoria de código, banco de dados ou API. Cadastro, edição, exclusão, revisão, autenticação administrativa, auditoria, paginação e operações de snapshot dependem de contratos autorizados. A gestão de conhecimento não implica capacidade de editar diretamente o índice vetorial do Portfolio AI. Não pressupõe RAGAS. Não inclui implementação, wireframes ou protótipos nesta etapa.

**Legenda:** P0 = bloqueador de segurança, governança ou integridade; P1 = necessário à experiência principal; P2 = melhoria complementar. IDs rastreiam os requisitos derivados. Estados e mensagens são propostas a mapear para os contratos reais.

## analise_de_risco

### Política de acesso atualizada — 13/12/2026

A consulta pública é a entrada padrão, sem Login, limitada a registros, atributos, documentos e relacionamentos públicos. Indicadores, busca, listagens, inspeções e relações inversas devem usar o mesmo recorte. Não entregar metadados privados no HTML, payload, cache ou agregações públicas. Login habilita a entrada administrativa, sujeita a autenticação e autorização efetivas por operação/objeto no backend.

O protótipo apresenta dois contextos visuais: visitante e administração demonstrativa. Não há credenciais aceitas como reais, persistência de senha, sessão autenticada ou mutações integradas. Cadastro, edição, exclusão, visibilidade, publicação e sincronização são prévias; só serão habilitados como operações reais após confirmação de contratos e permissões. Logout e expiração retomam o recorte público e limpam estado administrativo. Consulte a [política e os fluxos atualizados](access-policy.md).

### Pontos cegos do requisito

| ID | Prioridade | Risco / ponto cego | Requisito refinado e ação para desenvolvimento |
|---|---|---|---|
| KS-R01 | P0 | Acesso administrativo a documentos, fontes ou registros privados sem autorização efetiva | Proteger consultas e operações no servidor, com permissões por ação e escopo de dado conforme política definida. O cliente não é autoridade de acesso; esconder colunas e botões não protege o payload. |
| KS-R02 | P0 | Mudança de visibilidade não se propaga imediatamente ao MCP ou ao RAG | Definir política de publicação, atualização de snapshots, invalidação de caches e revogação. Não declarar dado privado removido de consumidores até confirmação verificável. Tratar revogação de acesso como requisito de segurança, não mera atualização eventual. |
| KS-R03 | P0 | Exclusão de registros relacionados pode romper referências e evidências | Identificar dependências, impedir ou exigir tratamento explícito de relacionamentos. Definir exclusão lógica/física, possibilidade de restauração e efeito nos consumidores. Sem suporte real, manter ações de exclusão indisponíveis. |
| KS-R04 | P0 | Alterações concorrentes sobrescrevem informações e evidências | Definir controle de versão/concorrência no backend, tratamento de conflito e recuperação de edição. Não assumir que um formulário no navegador impede edição simultânea. |
| KS-R05 | P0 | Classificação incorreta de evidência, experiência ou formação altera a factualidade do agente | Separar domínio, status, natureza da entidade, uso, associação, verificação, visibilidade e fonte. Não fundir valores desconhecidos, não registrados ou declarados em verificação independente. |
| KS-R06 | P0 | Exposição de fontes/documentos privados por URL, preview, exportação ou logs | Autorizar acesso individual a arquivos e referências; proteger URLs, aplicar minimização e redação, evitar previews automáticos de destinos externos. Não transmitir informação privada para analytics. |
| KS-R07 | P0 | Links, descrições e evidências podem conter conteúdo malicioso ou instruções para agentes | Sanitizar renderização; tratar conteúdo como dado, não instrução executável. Se houver upload, validar tipo, tamanho e conteúdo no servidor. A governança das fontes deve preservar a origem e a autorização de uso. |
| KS-R08 | P1 | Dashboard pode apresentar agregações enganosas por duplicidade, sobreposição ou filtros | Definir unidade e escopo dos indicadores. Contar cursos por identificador único quando essa for a regra; separar total de cursos, certificados e associações de trilhas. Não somar períodos profissionais sobrepostos como dedicação exclusiva. |
| KS-R09 | P1 | Listagem de dados incompleta, filtragem client-side de página parcial ou ordenação instável | Confirmar paginação, filtros e ordenação reais. Se operação for local, deixar escopo explícito; não apresentar total filtrado como total global sem suporte. |
| KS-R10 | P1 | Campos opcionais, valores desconhecidos e períodos incompletos podem parecer ausência de experiência | Definir distinção entre null, vazio, não informado, não aplicável e em andamento. Exibir datas parciais sem inventar dia, mês ou conclusão. |
| KS-R11 | P1 | Cadastro ou edição de duplicatas e associações ambíguas | Definir identificadores estáveis, regras de unicidade e normalização. Permitir distinguir tecnologias com nome parecido, instituições, provedores e versões. Validação definitiva pertence ao servidor. |
| KS-R12 | P1 | Salvamento parcial ou resposta perdida gera estado divergente da interface | Confirmar atomicidade das operações, semântica de erro e idempotência. Não declarar sucesso antes de retorno verificável; recarregar estado após resultado incerto. |
| KS-R13 | P1 | Snapshot e catálogo podem possuir versões distintas | Exibir versão, hash, escopo e data somente quando fornecidos. Separar catálogo atualizado, snapshot gerado e ingestão/indexação confirmada pelo consumidor. |
| KS-R14 | P1 | Rastreabilidade pode ser simulada sem trilha de auditoria disponível | Diferenciar histórico visual local de eventos de auditoria fornecidos pelo backend. Não inventar autor, data, diff, hash ou evento. Definir retenção e acesso à auditoria. |
| KS-R15 | P1 | Fluxos de revisão e publicação não possuem estados ou responsáveis definidos | Confirmar se workflow existe. Se não, tratar revisão como inspeção, não como transição persistida. Definir papéis, transições válidas e quem pode publicar/alterar visibilidade. |
| KS-R16 | P1 | Falhas parciais no dashboard e detalhes podem ser interpretadas como zero | Distinguir zero confirmado, dado ausente, erro e desatualização. Cada painel deve possuir estado próprio e ação de recuperação. |
| KS-R17 | P1 | Administração densa em tabelas e relações compromete usabilidade acessível | Navegação por teclado, cabeçalhos de tabela, rótulos, contraste, status não dependente de cor, alternativas responsivas, foco em diálogos e respeito a movimento reduzido. |
| KS-R18 | P2 | Filtros e preferências persistidos podem expor parâmetros ou causar listas vazias inesperadas | Persistir somente preferências não sensíveis e com escopo adequado; reset explícito de filtros; não inserir dados privados em URLs compartilháveis. |

### Dependências e decisões em aberto

| Decisão | Informação a confirmar | Consequência para a UI |
|---|---|---|
| Inventário de API | Endpoints de leitura, detalhe, escrita, exclusão e operações de snapshot existentes | Definir o que será integrado, prototipado ou omitido |
| Modelo de acesso | Autenticação, papéis, permissões, políticas de visibilidade e acesso a fontes | Rotas protegidas, ações permitidas, estados de acesso negado |
| Entidades e evidências | Enums, cardinalidades, estados de formação, associação e verificação | Formulários, filtros, labels e representação semântica |
| Listagens e agregações | Paginação, busca, ordenação, deduplicação, totalizadores e escopo | Tabelas, dashboard e consistência dos indicadores |
| Mutação e concorrência | Contrato de validação, versionamento, transações, conflitos e exclusão | Salvamento, erros por campo, revisão de alterações e recuperação |
| Publicação e sincronização | Geração de snapshots, versionamento, atualização de consumidores, revogação e confirmações | Estados de atualização do catálogo e sincronização, ações permitidas |
| Auditoria e privacidade | Eventos disponíveis, retenção, política de documentos e logs | Histórico, fontes, visibilidade e controles de proteção |

## mapeamento_de_estados

### Complementos da política pública e administrativa

| ID | Prioridade | Critério observável |
|---|---|---|
| KS-R19 | P0 | O recorte público deve ser aplicado no servidor a dados, atributos, referências, relações inversas e agregações; um badge ou filtro no cliente não constitui autorização. |
| KS-R20 | P1 | Logout, expiração e revogação removem conteúdo administrativo e invalidam estado/caches restritos; requisições antigas não podem reintroduzi-lo. |
| KS-S37 | P1 | Login apresenta labels, identificação, senha, visualização, validação associada, erro localizado e loading; regras de credenciais dependem do contrato real. |
| KS-S38 | P1 | A apresentação administrativa identifica usuário, contexto e Logout. Um acesso negado por operação não deve ser confundido com expiração da sessão inteira. |
| KS-S39 | P1 | A saída administrativa retorna ao recorte público e mantém a consulta pública acessível, sem reutilizar filtros ou detalhes restritos. |
| KS-S40 | P1 | Prévia administrativa, mensagens e operações demonstrativas são explícitas, sem senha persistida, credencial fixa, autenticação fictícia ou confirmação de mutação real. |
| KS-S41 | P1 | A futura sessão/capacidades compartilhadas entre Studio e MCP devem vir de mecanismo autorizado; componentes de apresentação não são autoridade de acesso. |
| KS-C33 | P0 | Buscar IDs/nomes privados ou navegar por relações públicas não revela existência nem metadados desses registros. |
| KS-C34 | P1 | Indicadores públicos e administrativos podem divergir; cada um declara o recorte usado e conta IDs únicos dentro dele. |
| KS-C35 | P1 | Expirar durante inspeção ou transição encerra o estado administrativo sem deixar conteúdo privado visível ou foco preso. |
| KS-C36 | P1 | Reabrir Login não restaura senha; o protótipo não envia os campos nem os grava em URL, storage ou logs. |
| KS-C37 | P1 | Falha de autenticação ou cancelamento não bloqueia a consulta pública nem habilita mutações. |

### Estados de UI necessários

| ID | Área / estado | Gatilho | Comportamento visual e ação disponível |
|---|---|---|---|
| KS-S01 | Acesso / visitante | Sessão administrativa ausente | Consultar recorte público sem Login; oferecer entrada administrativa sem bloquear a consulta. Nenhum dado protegido renderizado. |
| KS-S02 | Acesso / unauthorized | Permissão insuficiente para objeto/operação | Negar a operação com mensagem segura; preservar consulta ainda permitida e não revelar existência de registros restritos. |
| KS-S03 | Acesso / sessão expirada | Sessão administrativa inválida durante navegação | Retirar conteúdo e estado administrativo, voltar ao recorte público e oferecer novo Login. Recuperar rascunho somente se permitido pelo contrato. |
| KS-S04 | Dashboard / loading | Consulta de indicadores | Skeleton por painel, sem números provisórios. |
| KS-S05 | Dashboard / success | Agregações válidas | Mostrar total, unidade, escopo e data quando disponíveis; evitar interpretação incorreta de associação. |
| KS-S06 | Dashboard / empty | Catálogo autorizado sem dados | Estado inicial orientativo; ação de cadastro somente se suportada e autorizada. |
| KS-S07 | Dashboard / partial error | Parte dos indicadores falha | Painéis independentes; “indisponível” em vez de zero, com retentativa localizada. |
| KS-S08 | Dashboard / error ou stale | Falha geral ou dados sabidamente desatualizados | Informar condição e última atualização conhecida; não apresentar informação antiga como atual. |
| KS-S09 | Listagem / loading | Primeira consulta | Skeleton de tabela e filtros acessíveis. |
| KS-S10 | Listagem / success | Registros retornados | Tabela com ordenação, filtros, paginação e escopo conforme contrato. |
| KS-S11 | Listagem / empty | Domínio sem registros autorizados | Mensagem contextual, diferente de busca sem resultados. |
| KS-S12 | Listagem / filtro sem resultados | Busca/filtro retorna conjunto vazio | Mostrar filtros ativos e ação de limpar, sem oferecer cadastro como solução obrigatória. |
| KS-S13 | Listagem / atualização | Mudança de página, busca ou ordenação | Indicador local; descartar respostas atrasadas; preservar seleção somente se coerente. |
| KS-S14 | Listagem / error | Consulta falha | Mensagem e nova tentativa; dados antigos identificados quando preservados. |
| KS-S15 | Detalhes / loading | Abertura de entidade | Estrutura de seções; não misturar dados de entidade anteriormente selecionada. |
| KS-S16 | Detalhes / success | Registro válido e autorizado | Exibir atributos, relacionamentos e evidências disponíveis; seções independentes. |
| KS-S17 | Detalhes / dado incompleto | Campo desconhecido, ausente ou não aplicável | Labels semânticos distintos; não preencher datas, tecnologias ou comprovações por inferência. |
| KS-S18 | Detalhes / não encontrado ou acesso revogado | Registro removido ou não disponível ao operador | Não exibir conteúdo antigo; retornar à listagem com aviso seguro. |
| KS-S19 | Relacionamentos / loading, empty ou error | Consulta de entidades associadas | Estados separados por seção; falha não equivale a ausência de associação. |
| KS-S20 | Evidências / fonte restrita ou indisponível | Sem permissão, link inválido ou documento ausente | Exibir apenas metadados autorizados; não prometer acesso nem gerar conteúdo substituto. |
| KS-S21 | Formulário / edição (condicional) | Operação de escrita suportada e autorizada | Campos definidos por contrato, indicação de obrigatórios e versão do registro se disponível. |
| KS-S22 | Formulário / inválido | Falha de validação local ou de servidor | Erros acessíveis por campo, preservar rascunho e distinguir regra de negócio de falha técnica. |
| KS-S23 | Formulário / alterações não salvas | Edição diverge do registro carregado | Avisar antes de sair ou trocar entidade; permitir continuar ou descartar. |
| KS-S24 | Formulário / saving | Mutação enviada | Desabilitar duplo envio, manter dados e indicar processamento; não afirmar sucesso antes de confirmação. |
| KS-S25 | Formulário / success | Alteração confirmada | Atualizar registro e indicadores afetados; distinguir salvo de publicado/sincronizado. |
| KS-S26 | Formulário / conflito | Versão desatualizada ou duplicidade informada | Explicar conflito; recarregar, comparar quando suportado e preservar rascunho permitido. |
| KS-S27 | Formulário / erro ou resultado incerto | Falha técnica, timeout ou perda de resposta | Não assumir que mutação falhou; verificar estado antes de novo envio. |
| KS-S28 | Exclusão / confirmação (condicional) | Ação destrutiva autorizada | Identificar registro, escopo, consequências e dependências; permitir cancelar antes de enviar. |
| KS-S29 | Exclusão / bloqueada | Relacionamentos ou regras impedem remoção | Explicar impedimento sem expor referências restritas; indicar ação permitida. |
| KS-S30 | Exclusão / loading, success ou error | Operação enviada ou concluída | Atualizar lista apenas após confirmação; tratar resultado incerto e eventual propagação separadamente. |
| KS-S31 | Visibilidade / alteração pendente (condicional) | Mudança de acesso ou publicação solicitada | Mostrar impacto conhecido nos consumidores, confirmação e estado real da operação. |
| KS-S32 | Snapshot / loading, empty ou success | Consulta de versões e documentos | Mostrar metadados fornecidos; ausência de snapshot distinta de erro e de índice vazio. |
| KS-S33 | Snapshot / desatualizado ou inconsistente | Divergência detectável entre catálogo e snapshot | Identificar versões comparáveis; não inferir sincronização sem metadados suficientes. |
| KS-S34 | Sincronização / em andamento, sucesso ou falha (condicional) | Evento/status real de geração ou ingestão | Mostrar qual etapa foi confirmada; progresso apenas se fornecido. Não tratar geração de snapshot como ingestão concluída. |
| KS-S35 | Auditoria / loading, empty, error ou indisponível | Consulta de eventos, se suportada | Distinguir ausência de eventos, falta de acesso e ausência de funcionalidade; não inventar histórico. |
| KS-S36 | Layout / responsivo e acessível | Tela pequena, zoom, teclado ou leitor de tela | Navegação recolhível, tabelas com alternativa legível, ações e rótulos acessíveis. |

### Transições essenciais

- Consulta → listagem → detalhe → navegação entre relacionamentos, respeitando autorização em cada etapa.
- Edição autorizada → validação → salvamento → sucesso/conflito/erro incerto → recarga ou recuperação.
- Exclusão autorizada → confirmação → validação de dependências → remoção confirmada ou bloqueio.
- Alteração de visibilidade → confirmação da mudança no catálogo → atualização/revogação nos consumidores conforme política. As etapas não são equivalentes.
- Uma falha de consulta, fonte ou sincronização jamais deve produzir um valor zero ou selo de verificação falso.

## cenarios_ocultos

### Caminhos infelizes e critérios observáveis

| ID | Prioridade | Cenário / edge case | Comportamento esperado (critério de aceitação candidato) |
|---|---|---|---|
| KS-C01 | P0 | Usuário não autorizado acessa rota de detalhe, edição ou documento por ID | Backend nega acesso; não entrega atributos, relacionamentos, conteúdo privado ou existência sensível. |
| KS-C02 | P0 | Entidade pública possui relacionamento com documento privado | Exibir somente relação/metadados autorizados; link e conteúdo restrito não chegam ao cliente público. |
| KS-C03 | P0 | Registro público passa a privado enquanto MCP/Portfolio AI ainda possuem dados antigos | Revogação deve impedir exposição indevida nos consumidores conforme política de segurança; UI distingue alteração salva de propagação confirmada e alerta condição pendente. |
| KS-C04 | P0 | Operador exclui tecnologia associada a múltiplos projetos e experiências | Bloquear ou tratar dependências conforme regra real; não apagar relações silenciosamente nem prometer restauração não suportada. |
| KS-C05 | P0 | Dois operadores editam a mesma entidade | Detectar conflito de versão quando contrato suportar; não sobrescrever alteração alheia silenciosamente; preservar rascunho para decisão. |
| KS-C06 | P0 | Informação declarada é mostrada como competência verificada | UI mantém nível de evidência e categoria reais; não atribui proficiência ou experiência profissional por associação. |
| KS-C07 | P0 | Histórico acadêmico registra componente curricular pendente, tópico curricular ou aprovação | Mostrar categorias e status distintos; nunca agregar tópicos e disciplinas não aprovadas como componentes aprovados. |
| KS-C08 | P0 | Fonte contém HTML malicioso, link perigoso ou instrução de prompt injection | Renderizar como conteúdo não confiável; não executar instruções; limitar consumo pelo agente conforme política de ingestão. |
| KS-C09 | P0 | Usuário perde autorização com página de detalhe aberta | Revalidar acesso em nova operação/consulta; proteger cache e remover conteúdo da UI quando revogação for conhecida. |
| KS-C10 | P1 | Dashboard recebe zero de uma categoria e erro de outra | Zero exibido apenas no indicador válido; erro apresentado separadamente com recuperação. |
| KS-C11 | P1 | Curso aparece em mais de uma trilha | Contagem global por identificadores únicos conforme regra definida; associação por trilha explicitada, sem interpretar soma como total. |
| KS-C12 | P1 | Dois vínculos profissionais possuem meses sobrepostos ou data final desconhecida | Aplicar definição documentada de duração, união de períodos quando pertinente e limite temporal de vínculos abertos; não inferir senioridade ou dedicação exclusiva. |
| KS-C13 | P1 | Formação está em andamento, pendente de conclusão ou tem previsão estimada | Exibir status real e caráter estimado; não converter previsão em diploma ou data de conclusão. |
| KS-C14 | P1 | Tecnologia possui associação declarada, nota de teste ou simples menção textual | Mostrar tipos distintos; somente associação válida entra na listagem estruturada de tecnologias associadas. |
| KS-C15 | P1 | Campo contém null, zero, string vazia ou valor desconhecido | Preservar semântica; não substituir zero por vazio nem desconhecido por falso. |
| KS-C16 | P1 | Nomes semelhantes, aliases, acentos e versões de tecnologia | Pesquisa retorna registros conforme contrato; não mesclar entidades automaticamente; identificadores estáveis preservados. |
| KS-C17 | P1 | Filtros alterados rapidamente retornam respostas fora de ordem | Renderizar resultado da consulta mais recente; preservar filtros atuais e cancelar/ignorar respostas obsoletas. |
| KS-C18 | P1 | Último registro de uma página é excluído | Recalcular página válida e total após confirmação; não manter tabela vazia enganosa. |
| KS-C19 | P1 | Paginação retorna total desconhecido ou apenas subconjunto | Indicar escopo da lista; não inventar número de páginas ou contagem global. |
| KS-C20 | P1 | Lista de relacionamentos falha e detalhes principais funcionam | Mostrar detalhe disponível e erro localizado; não declarar ausência de evidência. |
| KS-C21 | P1 | Fonte externa indisponível ou documento sem acesso | Diferenciar falha externa, ausência de documento e autorização; não substituir fonte por outra presumida. |
| KS-C22 | P1 | Cadastro de entidade duplicada ou identificador já utilizado | Servidor valida unicidade; UI mostra conflito e preserva rascunho; não cria duplicata silenciosamente. |
| KS-C23 | P1 | Formulário possui período invertido, status incoerente ou campo obrigatório ausente | Aplicar regras reais de validação, indicar campos afetados; não corrigir informação sem decisão do operador. |
| KS-C24 | P1 | Operador navega para outra página com alterações não salvas | Avisar e permitir manter edição ou descartar; evitar perda silenciosa. |
| KS-C25 | P1 | Duplo clique em salvar/excluir ou timeout após mutação | Evitar duplicação local; verificar estado do servidor antes de repetir quando resultado for incerto. |
| KS-C26 | P1 | Backend aceita alteração do catálogo, mas snapshot ou ingestão falha | Mostrar sucesso de salvamento e falha/pêndencia de sincronização como eventos separados; não publicar selo de atualização geral. |
| KS-C27 | P1 | Snapshot possui hash diferente do esperado ou metadados incompletos | Sinalizar divergência verificável; não corrigir hash manualmente nem declarar integridade comprovada pela mera presença de um hash. |
| KS-C28 | P1 | Auditoria indisponível, sem eventos ou sem dados de autoria | Identificar condição real; não inventar quem alterou nem quando. |
| KS-C29 | P1 | Usuário abre operação de CRUD sem endpoint implementado | Ação ausente ou explicitamente demonstrativa; nenhuma alteração mock é apresentada como persistida no catálogo real. |
| KS-C30 | P1 | Usuário opera tabelas em dispositivo móvel ou teclado | Filtros, páginas, detalhes e ações essenciais continuam acessíveis; status não depende exclusivamente da cor. |
| KS-C31 | P2 | Preferências de tabela ou filtros salvos ficam incompatíveis com nova versão | Restaurar defaults seguros, oferecer limpar filtros; não persistir valores privados em preferências. |
| KS-C32 | P2 | Dashboard e tabela exibem números diferentes por escopos legítimos | Mostrar escopo, unidade e filtro de cada indicador; permitir compreender diferença sem manipular dados. |

## regras_de_negocio_conflitantes

O texto condiciona explicitamente operações administrativas ao suporte do backend. Os itens a seguir refinam tensões e lacunas, sem pressupor que o produto possua regras contraditórias já implementadas.

| ID | Tipo | Conflito ou lacuna | Resolução proposta |
|---|---|---|---|
| KS-B01 | Tensão | Gestão completa do catálogo × CRUD condicionado a endpoints existentes | Separar MVP de consulta de operações de escrita propostas. Habilitar apenas ações suportadas e autorizadas; protótipo identificado para o restante. |
| KS-B02 | Tensão | Consulta ampla de fontes × proteção de informação privada | Autorizar conteúdo e relacionamentos no servidor; evitar vazamento por previews, exportações, caches e respostas de erro. |
| KS-B03 | Lacuna crítica | Alterar visibilidade × consumidores RAG/MCP potencialmente desatualizados | Definir política de revogação, invalidação e atualização; negar acesso quando necessário e exibir confirmação por etapa. |
| KS-B04 | Lacuna | Exclusão de entidade × relacionamentos e rastreabilidade | Definir integridade referencial, dependências, política de exclusão e retenção. Não aplicar exclusão em cascata indiscriminada nem presumir lixeira. |
| KS-B05 | Tensão | Evidências declaradas × necessidade de credibilidade profissional | Apresentar natureza e nível de evidência separadamente. Uma tecnologia associada não comprova proficiência; estudo não equivale a experiência profissional. |
| KS-B06 | Lacuna | Revisar informação × workflow de aprovação | Definir se revisão é apenas consulta ou estado persistido. Papéis e transições de publicação são condicionados ao backend. |
| KS-B07 | Tensão | Indicadores sintéticos × contagens únicas e relações muitos-para-muitos | Definir unidade, escopo, data e regra de deduplicação para cada indicador; distinguir soma de associações de total de entidades. |
| KS-B08 | Lacuna | Duração e situação acadêmica × períodos abertos/estimados | Preservar datas e status documentados, não inferir conclusão, dedicação exclusiva ou senioridade. |
| KS-B09 | Lacuna | Alterações simultâneas × consistência da base | Exigir estratégia de concorrência no backend antes de liberar edição multioperador; tratar conflitos explicitamente. |
| KS-B10 | Tensão | Snapshots e hashes × interpretação de base sincronizada | Separar hash do snapshot, integridade verificada, versão atual do catálogo e confirmação de ingestão. Não atribuir automaticamente saúde ao índice vetorial. |
| KS-B11 | Tensão | Rastreabilidade desejada × auditoria disponível | Exibir eventos somente quando suportados; não confundir data de consulta ou histórico local com trilha de auditoria oficial. |
| KS-B12 | Tensão | Dados demonstrativos × decisões administrativas reais | Isolar mock e ambiente integrado, identificar demonstração; impedir mutação real não autorizada e feedback fictício de persistência. |
| KS-B13 | Tensão | Interface em português × identificadores técnicos e categorias originais | Labels pt-BR com mapeamento para valores reais do contrato; preservar IDs, enums, hashes, nomes técnicos e URLs quando autorizados. |

### Critérios de saída do refinamento

- [ ] Inventariar endpoints e permissões reais da branch de referência, separando leitura, mutação e sincronização.
- [ ] Definir regras de agregação, categorias, evidências e campos opcionais, preservando semântica dos dados.
- [ ] Aprovar política de visibilidade e revogação em catálogo, MCP e Portfolio AI.
- [ ] Confirmar integridade referencial, concorrência, exclusão e auditoria antes de liberar ações de escrita.
- [ ] Definir a distinção entre estado do catálogo, geração de snapshot e atualização dos consumidores.
- [ ] Aprovar estados KS-S01–KS-S36 e cenários KS-C01–KS-C32, marcando operações condicionais como não integradas até validação.

**Recorte inicial recomendado:** dashboard e navegação administrativa protegidos, listagens, filtros, detalhes, relacionamentos e evidências autorizadas, com metadados reais de snapshots quando disponíveis. Cadastro, edição, exclusão, revisão persistida e ações de sincronização dependem de contratos e políticas confirmados. Trata-se de proposta de MVP, não aprovação prévia do PO.

```mermaid
graph TD
    %% PROJETO 03 - PORTFOLIO KNOWLEDGE SERVICE
    %% Knowledge Management Platform
    %% Fonte: 01-refinement-portfolio-knowledge-service.md
    %% Cobertura: KS-S01 a KS-S41 e KS-C01 a KS-C37
    %% Fluxo proposto; CRUD, auditoria e sincronização dependem dos contratos reais da branch pos-ia.
    %% Falta de saldo: não aplicável ao domínio deste projeto.

    %% DEFINICOES DE ESTILO
    classDef error fill:#f96,stroke:#333,stroke-width:2px;
    classDef success fill:#9f6,stroke:#333,stroke-width:2px;
    classDef uiState fill:#e1f5fe,stroke:#01579b,stroke-width:1px;
    classDef process fill:#fff,stroke:#333,stroke-width:1px;
    classDef warning fill:#fff3cd,stroke:#b8860b,stroke-width:2px;
    classDef security fill:#f3e5f5,stroke:#6a1b9a,stroke-width:2px;

    %% 01 - CONSULTA PUBLICA E ADMINISTRACAO
    subgraph KS_ACCESS["01 - Consulta pública e acesso administrativo"]
        KS_Start["Acessar Portfolio Knowledge Studio"]
        KS_Start --> KS_LoadPage["UI: Loading da aplicação"]:::uiState
        KS_LoadPage --> KS_Public["Consultar apenas recorte público, incluindo agregações e relações"]:::security
        KS_Public --> KS_DashboardLoading
        KS_Public --> KS_RequestAdmin{"Solicitar administração?"}
        KS_RequestAdmin -- Não --> KS_Menu
        KS_RequestAdmin -- Sim --> KS_CheckAuth{"Sessão administrativa válida?"}
        KS_CheckAuth -- Não --> KS_Login["UI: Login administrativo acessível"]:::uiState
        KS_Login --> KS_Authenticate["Autenticar pelo mecanismo autorizado - integração futura"]
        KS_Authenticate --> KS_AuthResult{"Resultado da autenticação"}
        KS_AuthResult -- Credenciais inválidas --> KS_LoginError["UI: Falha de autenticação"]:::error
        KS_LoginError --> KS_Login
        KS_AuthResult -- Serviço indisponível --> KS_AuthUnavailable["UI: Serviço indisponível"]:::error
        KS_AuthUnavailable --> KS_Login
        KS_AuthResult -- Sucesso --> KS_CheckPermission
        KS_CheckAuth -- Sim --> KS_CheckPermission{"Operação e objetos autorizados?"}
        KS_CheckPermission -- Não --> KS_Unauthorized["UI: Acesso não autorizado"]:::error
        KS_Unauthorized --> KS_ClearProtected["Não entregar metadados ou dados privados; preservar consulta permitida"]:::security
        KS_ClearProtected --> KS_Public
        KS_CheckPermission -- Sim --> KS_Responsive["Apresentação administrativa no escopo autorizado"]
        KS_Responsive --> KS_DashboardLoading
        KS_Expired["UI: Sessão expirada ou acesso revogado"]:::error
        KS_Expired --> KS_ProtectCache["Retirar conteúdo administrativo, invalidar caches e limpar estado restrito"]:::security
        KS_ProtectCache --> KS_Public
        KS_Responsive --> KS_Logout["Logout pelo mecanismo compartilhado futuro"]
    end
    %% 02 - DASHBOARD POR ESCOPO DE ACESSO
    subgraph KS_DASHBOARD["02 - Dashboard e indicadores"]
        KS_DashboardLoading["UI: Loading Skeleton dos indicadores"]:::uiState
        KS_DashboardLoading --> KS_FetchSummary["Consultar resumo autorizado do catálogo"]
        KS_FetchSummary --> KS_SummaryResult{"Resultado da consulta"}

        KS_SummaryResult -- Sessão administrativa inválida --> KS_Expired

        KS_SummaryResult -- Falha geral --> KS_DashboardError["UI: Falha ao carregar indicadores"]:::error
        KS_DashboardError --> KS_CheckCached{"Existem dados anteriores autorizados?"}

        KS_CheckCached -- Sim --> KS_StaleData["UI: Dados desatualizados - Mostrar última atualização conhecida"]:::warning
        KS_CheckCached -- Não --> KS_DashboardRetry

        KS_StaleData --> KS_DashboardRetry{"Tentar novamente?"}
        KS_DashboardRetry -- Sim --> KS_DashboardLoading
        KS_DashboardRetry -- Não --> KS_Menu

        KS_SummaryResult -- Falha parcial --> KS_PartialDashboard["UI: Indicadores disponíveis e erros localizados"]:::warning
        KS_PartialDashboard --> KS_NoFalseZero["Não substituir indicadores indisponíveis por zero"]
        KS_NoFalseZero --> KS_PartialAction{"Repetir consulta do indicador afetado?"}

        KS_PartialAction -- Sim --> KS_FetchSummary
        KS_PartialAction -- Não --> KS_Menu

        KS_SummaryResult -- Sucesso --> KS_HasRecords{"Catálogo autorizado possui registros?"}

        KS_HasRecords -- Não --> KS_EmptyDashboard["UI: Empty State - Catálogo sem registros"]:::uiState
        KS_EmptyDashboard --> KS_Menu

        KS_HasRecords -- Sim --> KS_ValidateMetrics["Aplicar regras documentadas de agregação"]
        KS_ValidateMetrics --> KS_UniqueCourses["Contabilizar cursos por IDs únicos e distinguir associações por trilha"]
        KS_UniqueCourses --> KS_ExperienceDuration["Respeitar períodos sobrepostos, vínculos abertos e unidade de duração"]
        KS_ExperienceDuration --> KS_MetricScope["Exibir unidade, escopo, filtros e data dos indicadores"]
        KS_MetricScope --> KS_DashboardSuccess["UI: Dashboard carregado"]:::success
        KS_DashboardSuccess --> KS_Menu
    end

    %% 03 - NAVEGACAO PRINCIPAL
    subgraph KS_NAVIGATION["03 - Navegação por domínio"]
        KS_Menu{"Selecionar área da plataforma"}

        KS_Menu -- Dashboard --> KS_DashboardLoading
        KS_Menu -- Projetos --> KS_Projects["Domínio: Projetos"]
        KS_Menu -- Experiências --> KS_Experiences["Domínio: Experiências profissionais"]
        KS_Menu -- Formação --> KS_Education["Domínio: Formação acadêmica"]
        KS_Menu -- Cursos --> KS_Courses["Domínio: Cursos e certificações"]
        KS_Menu -- Tecnologias --> KS_Technologies["Domínio: Competências e tecnologias"]
        KS_Menu -- Evidências --> KS_Evidence["Domínio: Fontes e evidências"]
        KS_Menu -- Snapshots --> KS_SnapshotLoading
        KS_Menu -- Auditoria --> KS_AuditSupported
        KS_Menu -- Preferências --> KS_Preferences

        KS_Projects --> KS_ListLoading
        KS_Experiences --> KS_ListLoading
        KS_Education --> KS_ListLoading
        KS_Courses --> KS_ListLoading
        KS_Technologies --> KS_ListLoading
        KS_Evidence --> KS_ListLoading
    end

    %% 04 - LISTAGENS, PESQUISA E FILTROS
    subgraph KS_LISTING["04 - Consulta e listagem de entidades"]
        KS_ListLoading["UI: Loading Skeleton da tabela"]:::uiState
        KS_ListLoading --> KS_LoadRecords["Consultar registros autorizados"]
        KS_LoadRecords --> KS_ListResult{"Resultado da consulta"}

        KS_ListResult -- Acesso revogado --> KS_Expired

        KS_ListResult -- Timeout --> KS_ListTimeout["UI: Tempo limite excedido"]:::error
        KS_ListTimeout --> KS_ListRetry

        KS_ListResult -- Falha de rede ou API --> KS_ListError["UI: Erro ao carregar registros"]:::error
        KS_ListError --> KS_ListRetry{"Tentar novamente?"}

        KS_ListRetry -- Sim --> KS_ListLoading
        KS_ListRetry -- Não --> KS_Menu

        KS_ListResult -- Sucesso --> KS_CheckLatest{"Resposta corresponde à consulta mais recente?"}

        KS_CheckLatest -- Não --> KS_IgnoreOld["Ignorar resposta atrasada"]
        KS_IgnoreOld --> KS_ListLoading

        KS_CheckLatest -- Sim --> KS_CheckListEmpty{"Existem registros retornados?"}

        KS_CheckListEmpty -- Não --> KS_HasFilter{"Pesquisa ou filtros ativos?"}

        KS_HasFilter -- Sim --> KS_EmptyFilter["UI: Empty State - Nenhum resultado para os filtros"]:::uiState
        KS_EmptyFilter --> KS_ClearFilter["Limpar ou modificar filtros"]
        KS_ClearFilter --> KS_ListRefresh

        KS_HasFilter -- Não --> KS_EmptyList["UI: Empty State - Nenhum registro disponível"]:::uiState
        KS_EmptyList --> KS_EmptyAction{"Cadastro disponível e autorizado?"}

        KS_EmptyAction -- Não --> KS_Menu
        KS_EmptyAction -- Sim --> KS_WriteSupport

        KS_CheckListEmpty -- Sim --> KS_NormalizeRecords["Preservar IDs, categorias, aliases e semântica dos valores"]
        KS_NormalizeRecords --> KS_CheckPagination{"Total e paginação confirmados pelo contrato?"}

        KS_CheckPagination -- Não --> KS_PartialList["UI: Indicar subconjunto sem inventar total global"]:::warning
        KS_CheckPagination -- Sim --> KS_ShowPagination["Exibir paginação real"]

        KS_PartialList --> KS_ListSuccess
        KS_ShowPagination --> KS_ListSuccess["UI: Listagem de registros carregada"]:::success

        KS_ListSuccess --> KS_ListAction{"Ação do operador"}

        KS_ListAction -- Pesquisar ou filtrar --> KS_ListRefresh
        KS_ListAction -- Ordenar ou mudar página --> KS_ListRefresh

        KS_ListRefresh["UI: Atualizando resultados"]:::uiState
        KS_ListRefresh --> KS_LoadRecords

        KS_ListAction -- Abrir registro --> KS_SelectRecord["Selecionar entidade por identificador estável"]
        KS_SelectRecord --> KS_DetailLoading

        KS_ListAction -- Cadastrar registro --> KS_WriteSupport
        KS_ListAction -- Alterar preferências --> KS_Preferences
        KS_ListAction -- Voltar --> KS_Menu
    end

    %% 05 - DETALHES E RELACIONAMENTOS
    subgraph KS_DETAILS["05 - Detalhes e evidências"]
        KS_DetailLoading["UI: Loading dos detalhes"]:::uiState
        KS_DetailLoading --> KS_CheckRecordAccess{"Registro e relacionamentos autorizados?"}

        KS_CheckRecordAccess -- Não --> KS_RecordDenied["UI: Registro indisponível ou acesso não autorizado"]:::error
        KS_RecordDenied --> KS_ListLoading

        KS_CheckRecordAccess -- Sim --> KS_FetchDetail["Consultar detalhes da entidade"]
        KS_FetchDetail --> KS_DetailResult{"Resultado da consulta"}

        KS_DetailResult -- Acesso revogado --> KS_Expired
        KS_DetailResult -- Não encontrado --> KS_RecordMissing["UI: Registro removido ou não encontrado"]:::error
        KS_RecordMissing --> KS_ListLoading

        KS_DetailResult -- Erro ou timeout --> KS_DetailError["UI: Falha ao carregar detalhes"]:::error
        KS_DetailError --> KS_DetailRetry{"Tentar novamente?"}

        KS_DetailRetry -- Sim --> KS_DetailLoading
        KS_DetailRetry -- Não --> KS_ListLoading

        KS_DetailResult -- Sucesso --> KS_CheckIncomplete{"Existem campos ausentes ou desconhecidos?"}

        KS_CheckIncomplete -- Sim --> KS_MissingFields["UI: Diferenciar desconhecido, ausente, não aplicável e zero"]:::warning
        KS_CheckIncomplete -- Não --> KS_EvidenceValidation

        KS_MissingFields --> KS_EvidenceValidation["Preservar natureza e nível de evidência"]
        KS_EvidenceValidation --> KS_AcademicValidation["Distinguir componentes aprovados, pendentes e tópicos curriculares"]
        KS_AcademicValidation --> KS_EducationStatus["Preservar situação acadêmica e datas estimadas"]
        KS_EducationStatus --> KS_TechnologyValidation["Distinguir tecnologia associada, nota de teste e menção textual"]
        KS_TechnologyValidation --> KS_DetailSuccess["UI: Detalhes da entidade disponíveis"]:::success

        KS_DetailSuccess --> KS_RelationshipLoading["UI: Loading de relacionamentos"]:::uiState
        KS_RelationshipLoading --> KS_RelationshipResult{"Resultado dos relacionamentos"}

        KS_RelationshipResult -- Erro --> KS_RelationshipError["UI: Erro localizado - Manter detalhes disponíveis"]:::error
        KS_RelationshipError --> KS_RelationshipAction{"Repetir consulta da seção?"}

        KS_RelationshipAction -- Sim --> KS_RelationshipLoading
        KS_RelationshipAction -- Não --> KS_DetailActions

        KS_RelationshipResult -- Vazio --> KS_EmptyRelationship["UI: Empty State - Nenhuma associação registrada"]:::uiState
        KS_RelationshipResult -- Sucesso --> KS_ShowRelationships["UI: Relacionamentos autorizados"]:::success

        KS_EmptyRelationship --> KS_DetailActions
        KS_ShowRelationships --> KS_DetailActions

        KS_DetailActions{"Ação sobre o registro"}

        KS_DetailActions -- Consultar fonte --> KS_SourceAccess{"Fonte e conteúdo autorizados?"}

        KS_SourceAccess -- Não --> KS_RestrictedSource["UI: Fonte restrita - Exibir apenas metadados permitidos"]:::warning
        KS_RestrictedSource --> KS_DetailActions

        KS_SourceAccess -- Sim --> KS_SourceLoading["UI: Loading da fonte"]:::uiState
        KS_SourceLoading --> KS_SourceResult{"Fonte disponível?"}

        KS_SourceResult -- Documento ausente --> KS_SourceMissing["UI: Documento não disponível"]:::warning
        KS_SourceResult -- Falha externa --> KS_SourceError["UI: Erro ao consultar fonte"]:::error
        KS_SourceResult -- Sucesso --> KS_SanitizeSource["Sanitizar conteúdo, links e instruções maliciosas"]:::security

        KS_SourceMissing --> KS_DetailActions
        KS_SourceError --> KS_DetailActions

        KS_SanitizeSource --> KS_SafeSource{"Conteúdo seguro para apresentação?"}

        KS_SafeSource -- Não --> KS_SourceBlocked["UI: Conteúdo bloqueado por segurança"]:::error
        KS_SourceBlocked --> KS_DetailActions

        KS_SafeSource -- Sim --> KS_ShowSource["UI: Evidência autorizada disponível"]:::success
        KS_ShowSource --> KS_DetailActions

        KS_DetailActions -- Editar ou revisar --> KS_WriteSupport
        KS_DetailActions -- Excluir --> KS_DeleteSupport
        KS_DetailActions -- Alterar visibilidade --> KS_VisibilitySupport
        KS_DetailActions -- Voltar --> KS_ListLoading
    end

    %% 06 - CADASTRO, EDICAO E REVISAO
    subgraph KS_MUTATION["06 - Operações de escrita condicionais"]
        KS_WriteSupport{"Operação implementada no backend?"}

        KS_WriteSupport -- Não --> KS_WriteUnavailable["UI: Operação indisponível ou demonstração identificada"]:::warning
        KS_WriteUnavailable --> KS_Menu

        KS_WriteSupport -- Sim --> KS_WritePermission{"Operador possui permissão de escrita?"}

        KS_WritePermission -- Não --> KS_WriteDenied["UI: Operação não autorizada"]:::error
        KS_WriteDenied --> KS_ListLoading

        KS_WritePermission -- Sim --> KS_FormLoading["UI: Loading do formulário"]:::uiState
        KS_FormLoading --> KS_FormLoadResult{"Formulário e dados disponíveis?"}

        KS_FormLoadResult -- Não --> KS_FormLoadError["UI: Falha ao carregar formulário"]:::error
        KS_FormLoadError --> KS_ListLoading

        KS_FormLoadResult -- Sim --> KS_EditForm["UI: Formulário de cadastro, edição ou revisão"]:::uiState
        KS_EditForm --> KS_FormAction{"Ação do operador"}

        KS_FormAction -- Alterar campos --> KS_EditForm
        KS_FormAction -- Sair ou trocar registro --> KS_CheckUnsaved{"Existem alterações não salvas?"}

        KS_CheckUnsaved -- Não --> KS_ListLoading
        KS_CheckUnsaved -- Sim --> KS_UnsavedWarning["UI: Aviso de alterações não salvas"]:::warning

        KS_UnsavedWarning --> KS_DiscardChanges{"Descartar alterações?"}

        KS_DiscardChanges -- Sim --> KS_ListLoading
        KS_DiscardChanges -- Não --> KS_EditForm

        KS_FormAction -- Salvar --> KS_ValidateFields{"Campos obrigatórios e formatos válidos?"}

        KS_ValidateFields -- Não --> KS_FieldError["UI: Erros de validação por campo"]:::error
        KS_FieldError --> KS_EditForm

        KS_ValidateFields -- Sim --> KS_BusinessRules{"Períodos, categorias, status e relações são coerentes?"}

        KS_BusinessRules -- Não --> KS_BusinessError["UI: Regra de negócio violada"]:::error
        KS_BusinessError --> KS_EditForm

        KS_BusinessRules -- Sim --> KS_ConfirmWriteAccess{"Permissão de escrita ainda válida?"}

        KS_ConfirmWriteAccess -- Não --> KS_Expired
        KS_ConfirmWriteAccess -- Sim --> KS_CheckConcurrency{"Edição concorrente pode ser controlada pelo contrato?"}

        KS_CheckConcurrency -- Não --> KS_ConcurrencyUnavailable["UI: Edição bloqueada até existir política segura de concorrência"]:::warning
        KS_ConcurrencyUnavailable --> KS_ListLoading

        KS_CheckConcurrency -- Sim --> KS_CheckDuplicateWrite{"Envio desta alteração já iniciado?"}

        KS_CheckDuplicateWrite -- Sim --> KS_DuplicateWrite["UI: Salvamento em andamento - Impedir duplicação"]:::warning
        KS_DuplicateWrite --> KS_Saving

        KS_CheckDuplicateWrite -- Não --> KS_SendMutation["Enviar mutação autorizada"]
        KS_SendMutation --> KS_Saving["UI: Loading - Salvando registro"]:::uiState
        KS_Saving --> KS_SaveResult{"Resultado informado pelo servidor"}

        KS_SaveResult -- Acesso negado ou revogado --> KS_Expired

        KS_SaveResult -- Validação rejeitada --> KS_ServerValidation["UI: Erros de validação do servidor"]:::error
        KS_ServerValidation --> KS_EditForm

        KS_SaveResult -- Identificador duplicado --> KS_DuplicateRecord["UI: Registro duplicado"]:::error
        KS_DuplicateRecord --> KS_EditForm

        KS_SaveResult -- Conflito de versão --> KS_VersionConflict["UI: Registro alterado por outro operador"]:::error
        KS_VersionConflict --> KS_ConflictResolution["Preservar rascunho e recarregar versão atual"]
        KS_ConflictResolution --> KS_CompareVersions{"Comparação de versões suportada?"}

        KS_CompareVersions -- Sim --> KS_ShowDifferences["UI: Apresentar diferenças para decisão"]:::warning
        KS_CompareVersions -- Não --> KS_ManualReview["UI: Revisar registro atualizado manualmente"]:::warning

        KS_ShowDifferences --> KS_EditForm
        KS_ManualReview --> KS_EditForm

        KS_SaveResult -- Falha técnica confirmada --> KS_SaveError["UI: Falha ao salvar - Preservar rascunho"]:::error
        KS_SaveError --> KS_EditForm

        KS_SaveResult -- Timeout ou resposta perdida --> KS_UnknownMutation["UI: Resultado do salvamento desconhecido"]:::warning
        KS_UnknownMutation --> KS_VerifyMutation["Consultar estado real antes de repetir a operação"]
        KS_VerifyMutation --> KS_MutationStatus{"Estado da mutação confirmado?"}

        KS_MutationStatus -- Alteração aplicada --> KS_SaveSuccess
        KS_MutationStatus -- Alteração não aplicada --> KS_EditForm
        KS_MutationStatus -- Indeterminado --> KS_MutationPending["UI: Verificação pendente - Não repetir automaticamente"]:::warning
        KS_MutationPending --> KS_ListLoading

        KS_SaveResult -- Sucesso --> KS_SaveSuccess["UI: Registro salvo no catálogo"]:::success
        KS_SaveSuccess --> KS_RefreshAffected["Atualizar registro, relacionamentos e indicadores afetados"]
        KS_RefreshAffected --> KS_PropagationCheck
    end

    %% 07 - EXCLUSAO E INTEGRIDADE REFERENCIAL
    subgraph KS_DELETE["07 - Exclusão de registros"]
        KS_DeleteSupport{"Exclusão implementada e autorizada?"}

        KS_DeleteSupport -- Não --> KS_DeleteUnavailable["UI: Exclusão indisponível ou não autorizada"]:::error
        KS_DeleteUnavailable --> KS_DetailActions

        KS_DeleteSupport -- Sim --> KS_CheckDependencies["Consultar dependências e regras de integridade"]
        KS_CheckDependencies --> KS_DependencyStatus{"Dependências e consequências conhecidas?"}

        KS_DependencyStatus -- Não --> KS_DependencyUnknown["UI: Não foi possível verificar dependências"]:::error
        KS_DependencyUnknown --> KS_DetailActions

        KS_DependencyStatus -- Sim --> KS_DeleteAllowed{"Regras permitem remover o registro?"}

        KS_DeleteAllowed -- Não --> KS_DeleteBlocked["UI: Exclusão bloqueada por relacionamentos ou regra de negócio"]:::error
        KS_DeleteBlocked --> KS_DetailActions

        KS_DeleteAllowed -- Sim --> KS_ConfirmDelete{"Confirmar registro, escopo e consequências?"}

        KS_ConfirmDelete -- Não --> KS_DetailActions
        KS_ConfirmDelete -- Sim --> KS_ValidateDelete["Revalidar autorização e dependências no servidor"]
        KS_ValidateDelete --> KS_DeleteValidation{"Exclusão ainda permitida?"}

        KS_DeleteValidation -- Não --> KS_DeleteBlocked
        KS_DeleteValidation -- Sim --> KS_DeleteRequest["Enviar exclusão única e autorizada"]

        KS_DeleteRequest --> KS_DeleteLoading["UI: Loading - Excluindo registro"]:::uiState
        KS_DeleteLoading --> KS_DeleteResult{"Resultado da exclusão"}

        KS_DeleteResult -- Acesso revogado --> KS_Expired
        KS_DeleteResult -- Conflito de integridade --> KS_DeleteBlocked

        KS_DeleteResult -- Falha confirmada --> KS_DeleteError["UI: Erro ao excluir registro"]:::error
        KS_DeleteError --> KS_DetailActions

        KS_DeleteResult -- Timeout ou resposta perdida --> KS_DeleteUnknown["UI: Resultado da exclusão desconhecido"]:::warning
        KS_DeleteUnknown --> KS_VerifyDeletion["Consultar estado real do registro sem reenviar"]
        KS_VerifyDeletion --> KS_DeletionVerified{"Exclusão confirmada?"}

        KS_DeletionVerified -- Sim --> KS_DeleteSuccess
        KS_DeletionVerified -- Não aplicada --> KS_DetailActions
        KS_DeletionVerified -- Indeterminada --> KS_MutationPending

        KS_DeleteResult -- Sucesso --> KS_DeleteSuccess["UI: Registro excluído no escopo confirmado"]:::success
        KS_DeleteSuccess --> KS_AdjustPagination["Recalcular página, totais e seleção após exclusão"]
        KS_AdjustPagination --> KS_PropagationCheck
    end

    %% 08 - VISIBILIDADE E REVOGACAO DE ACESSO
    subgraph KS_VISIBILITY["08 - Controle de visibilidade"]
        KS_VisibilitySupport{"Alteração de visibilidade implementada e autorizada?"}

        KS_VisibilitySupport -- Não --> KS_VisibilityUnavailable["UI: Alteração de visibilidade indisponível"]:::warning
        KS_VisibilityUnavailable --> KS_DetailActions

        KS_VisibilitySupport -- Sim --> KS_SelectVisibility["Selecionar visibilidade permitida"]
        KS_SelectVisibility --> KS_CheckExposure{"Mudança pode ampliar exposição de dados?"}

        KS_CheckExposure -- Sim --> KS_ExposureReview["Revisar fontes, relacionamentos e conteúdo sensível"]:::security
        KS_CheckExposure -- Não --> KS_RevocationCheck

        KS_ExposureReview --> KS_ExposureAllowed{"Publicação permitida pela política?"}

        KS_ExposureAllowed -- Não --> KS_ExposureBlocked["UI: Publicação bloqueada por privacidade"]:::error
        KS_ExposureBlocked --> KS_SelectVisibility
        KS_ExposureAllowed -- Sim --> KS_RevocationCheck

        KS_RevocationCheck{"Mudança exige revogação nos consumidores?"}

        KS_RevocationCheck -- Sim --> KS_ValidateRevocation{"Existe mecanismo seguro de revogação e invalidação?"}

        KS_ValidateRevocation -- Não --> KS_RevocationBlocked["UI: Mudança bloqueada - Risco de exposição de dados antigos"]:::error
        KS_RevocationBlocked --> KS_DetailActions

        KS_ValidateRevocation -- Sim --> KS_ImpactReview["Apresentar impacto conhecido no MCP e Portfolio AI"]:::security
        KS_ImpactReview --> KS_ConfirmVisibility

        KS_RevocationCheck -- Não --> KS_ConfirmVisibility{"Confirmar alteração de visibilidade?"}

        KS_ConfirmVisibility -- Não --> KS_DetailActions
        KS_ConfirmVisibility -- Sim --> KS_ApplyVisibility["Solicitar alteração única com autorização revalidada"]
        KS_ApplyVisibility --> KS_VisibilityLoading["UI: Alterando visibilidade"]:::uiState
        KS_VisibilityLoading --> KS_VisibilityResult{"Resultado confirmado?"}

        KS_VisibilityResult -- Acesso revogado --> KS_Expired

        KS_VisibilityResult -- Falha confirmada --> KS_VisibilityError["UI: Falha ao alterar visibilidade"]:::error
        KS_VisibilityError --> KS_DetailActions

        KS_VisibilityResult -- Timeout ou resultado incerto --> KS_VisibilityUnknown["UI: Visibilidade ainda não confirmada"]:::warning
        KS_VisibilityUnknown --> KS_VerifyVisibility["Consultar estado real e manter política restritiva"]
        KS_VerifyVisibility --> KS_VisibilityVerified{"Alteração aplicada?"}

        KS_VisibilityVerified -- Não --> KS_DetailActions
        KS_VisibilityVerified -- Indeterminada --> KS_MutationPending
        KS_VisibilityVerified -- Sim --> KS_VisibilitySuccess

        KS_VisibilityResult -- Sim --> KS_VisibilitySuccess["UI: Visibilidade alterada no catálogo"]:::success
        KS_VisibilitySuccess --> KS_PropagationCheck
    end

    %% 09 - DOCUMENTOS, SNAPSHOTS E SINCRONIZACAO
    subgraph KS_SYNC["09 - Snapshots e propagação do conhecimento"]
        KS_SnapshotLoading["UI: Loading de documentos e snapshots"]:::uiState
        KS_SnapshotLoading --> KS_FetchSnapshots["Consultar metadados autorizados de snapshots"]
        KS_FetchSnapshots --> KS_SnapshotResult{"Resultado da consulta"}

        KS_SnapshotResult -- Acesso negado --> KS_Expired
        KS_SnapshotResult -- Erro ou timeout --> KS_SnapshotError["UI: Falha ao consultar snapshots"]:::error
        KS_SnapshotError --> KS_SnapshotRetry{"Tentar novamente?"}

        KS_SnapshotRetry -- Sim --> KS_SnapshotLoading
        KS_SnapshotRetry -- Não --> KS_Menu

        KS_SnapshotResult -- Vazio --> KS_EmptySnapshot["UI: Empty State - Nenhum snapshot disponível"]:::uiState
        KS_EmptySnapshot --> KS_Menu

        KS_SnapshotResult -- Sucesso --> KS_CheckMetadata{"Metadados suficientes para verificar integridade?"}

        KS_CheckMetadata -- Não --> KS_MetadataWarning["UI: Integridade não verificável com os dados disponíveis"]:::warning
        KS_MetadataWarning --> KS_SnapshotView

        KS_CheckMetadata -- Sim --> KS_CheckHash{"Hash e versão correspondem ao esperado?"}

        KS_CheckHash -- Não --> KS_HashMismatch["UI: Snapshot inconsistente - Divergência de integridade"]:::error
        KS_HashMismatch --> KS_SnapshotView

        KS_CheckHash -- Sim --> KS_SnapshotIntegrity["UI: Integridade verificada no escopo disponível"]:::success
        KS_SnapshotIntegrity --> KS_CheckCurrentVersion{"Snapshot corresponde à versão atual do catálogo?"}

        KS_CheckCurrentVersion -- Não --> KS_StaleSnapshot["UI: Snapshot desatualizado"]:::warning
        KS_CheckCurrentVersion -- Não verificável --> KS_UnknownVersion["UI: Atualização não verificável"]:::warning
        KS_CheckCurrentVersion -- Sim --> KS_SnapshotView

        KS_StaleSnapshot --> KS_SnapshotView
        KS_UnknownVersion --> KS_SnapshotView

        KS_SnapshotView["UI: Metadados de documentos e versões disponíveis"]:::uiState
        KS_SnapshotView --> KS_SnapshotAction{"Próxima ação"}

        KS_SnapshotAction -- Atualizar consulta --> KS_SnapshotLoading
        KS_SnapshotAction -- Consultar propagação --> KS_PropagationCheck
        KS_SnapshotAction -- Gerar ou sincronizar --> KS_SyncSupport
        KS_SnapshotAction -- Voltar --> KS_Menu

        KS_PropagationCheck{"Alteração exige propagação para MCP ou RAG?"}

        KS_PropagationCheck -- Não --> KS_OperationComplete["UI: Operação concluída no catálogo"]:::success
        KS_OperationComplete --> KS_ListLoading

        KS_PropagationCheck -- Sim --> KS_PropagationPrivacy{"Existe revogação de acesso envolvida?"}

        KS_PropagationPrivacy -- Sim --> KS_EnforceRevocation["Aplicar política de revogação e impedir acesso a dados antigos"]:::security
        KS_EnforceRevocation --> KS_PropagationStatus

        KS_PropagationPrivacy -- Não --> KS_PropagationStatus{"Status de propagação confirmado?"}

        KS_PropagationStatus -- Confirmado --> KS_PropagationSuccess["UI: Atualização dos consumidores confirmada no escopo real"]:::success
        KS_PropagationSuccess --> KS_ListLoading

        KS_PropagationStatus -- Pendente --> KS_PropagationPending["UI: Catálogo atualizado - Propagação pendente"]:::warning
        KS_PropagationStatus -- Falha --> KS_PropagationFailed["UI: Alteração salva, mas sincronização falhou"]:::error
        KS_PropagationStatus -- Sem metadados --> KS_PropagationUnknown["UI: Sincronização não verificável"]:::warning

        KS_PropagationPending --> KS_RecoverySync
        KS_PropagationFailed --> KS_RecoverySync
        KS_PropagationUnknown --> KS_RecoverySync

        KS_RecoverySync{"Ação de recuperação solicitada?"}

        KS_RecoverySync -- Não --> KS_Menu
        KS_RecoverySync -- Consultar status --> KS_SnapshotLoading
        KS_RecoverySync -- Solicitar sincronização --> KS_SyncSupport

        KS_SyncSupport{"Operação de sincronização implementada e autorizada?"}

        KS_SyncSupport -- Não --> KS_SyncUnavailable["UI: Sincronização manual indisponível"]:::warning
        KS_SyncUnavailable --> KS_SnapshotView

        KS_SyncSupport -- Sim --> KS_ConfirmSync{"Confirmar geração ou sincronização?"}

        KS_ConfirmSync -- Não --> KS_SnapshotView
        KS_ConfirmSync -- Sim --> KS_StartSync["Solicitar operação autorizada sem envio duplicado"]
        KS_StartSync --> KS_SyncLoading["UI: Sincronização em andamento - Progresso somente se informado"]:::uiState

        KS_SyncLoading --> KS_GenerationResult{"Resultado da geração do snapshot"}

        KS_GenerationResult -- Pendente --> KS_SyncLoading
        KS_GenerationResult -- Erro --> KS_GenerationError["UI: Falha na geração do snapshot"]:::error
        KS_GenerationError --> KS_RecoverySync

        KS_GenerationResult -- Timeout --> KS_SyncTimeout["UI: Resultado da sincronização desconhecido"]:::warning
        KS_SyncTimeout --> KS_SnapshotLoading

        KS_GenerationResult -- Sucesso --> KS_GenerationSuccess["UI: Snapshot gerado - Ingestão ainda não confirmada"]:::success
        KS_GenerationSuccess --> KS_IngestionStatus{"Estado confirmado da ingestão nos consumidores"}

        KS_IngestionStatus -- Pendente --> KS_IngestionPending["UI: Aguardando confirmação de ingestão"]:::warning
        KS_IngestionStatus -- Falha --> KS_IngestionError["UI: Snapshot disponível, mas ingestão falhou"]:::error
        KS_IngestionStatus -- Não verificável --> KS_PropagationUnknown
        KS_IngestionStatus -- Sucesso confirmado --> KS_PropagationCheck

        KS_IngestionPending --> KS_RecoverySync
        KS_IngestionError --> KS_RecoverySync
    end

    %% 10 - AUDITORIA
    subgraph KS_AUDIT["10 - Auditoria e rastreabilidade"]
        KS_AuditSupported{"Consulta de auditoria suportada?"}

        KS_AuditSupported -- Não --> KS_AuditUnavailable["UI: Auditoria não disponibilizada pelo backend"]:::warning
        KS_AuditUnavailable --> KS_Menu

        KS_AuditSupported -- Sim --> KS_AuditAccess{"Operador possui acesso aos eventos?"}

        KS_AuditAccess -- Não --> KS_AuditDenied["UI: Consulta de auditoria não autorizada"]:::error
        KS_AuditDenied --> KS_Menu

        KS_AuditAccess -- Sim --> KS_AuditLoading["UI: Loading dos eventos de auditoria"]:::uiState
        KS_AuditLoading --> KS_AuditResult{"Resultado da consulta de eventos"}

        KS_AuditResult -- Erro ou timeout --> KS_AuditError["UI: Falha ao consultar auditoria"]:::error
        KS_AuditError --> KS_AuditRetry{"Tentar novamente?"}

        KS_AuditRetry -- Sim --> KS_AuditLoading
        KS_AuditRetry -- Não --> KS_Menu

        KS_AuditResult -- Vazio --> KS_EmptyAudit["UI: Empty State - Nenhum evento registrado"]:::uiState
        KS_EmptyAudit --> KS_Menu

        KS_AuditResult -- Sucesso --> KS_CheckAuditMetadata{"Autoria, data e detalhes disponíveis?"}

        KS_CheckAuditMetadata -- Não --> KS_AuditIncomplete["UI: Metadados de auditoria incompletos"]:::warning
        KS_AuditIncomplete --> KS_ShowAudit

        KS_CheckAuditMetadata -- Sim --> KS_ShowAudit["UI: Eventos reais e autorizados de auditoria"]:::success
        KS_ShowAudit --> KS_Menu
    end

    %% 11 - PREFERENCIAS E ENCERRAMENTO
    subgraph KS_SETTINGS["11 - Preferências e encerramento"]
        KS_Preferences["UI: Preferências de tema, tabelas e filtros"]:::uiState
        KS_Preferences --> KS_ValidatePreferences{"Preferências compatíveis com a versão atual?"}

        KS_ValidatePreferences -- Não --> KS_PreferencesReset["UI: Restaurar configurações padrão seguras"]:::warning
        KS_PreferencesReset --> KS_Preferences

        KS_ValidatePreferences -- Sim --> KS_SavePreferences["Salvar apenas preferências não sensíveis"]
        KS_SavePreferences --> KS_PreferencesResult{"Preferências salvas?"}

        KS_PreferencesResult -- Não --> KS_PreferencesError["UI: Não foi possível persistir preferências"]:::warning
        KS_PreferencesResult -- Sim --> KS_PreferencesSuccess["UI: Preferências atualizadas"]:::success

        KS_PreferencesError --> KS_Menu
        KS_PreferencesSuccess --> KS_Menu

        KS_Menu -- Logout administrativo --> KS_Logout
        KS_Logout --> KS_ClearSessionData["Remover dados protegidos da sessão conforme política"]:::security
        KS_ClearSessionData --> KS_End["UI: Consulta pública disponível"]:::uiState
        KS_End --> KS_Public
    end
```
