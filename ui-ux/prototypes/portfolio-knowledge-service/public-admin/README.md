# Knowledge Studio — consulta pública e administração demonstrativa

Refinamento de **13/12/2026**. O Studio agora inicia em consulta pública; Login abre uma experiência administrativa explicitamente demonstrativa. Não houve integração, instalação de dependências ou alteração do MCP, Home, Portfolio AI, Header/Footer, preferências ou AmbientBackground compartilhados.

## Decisões e escopo

- Visitantes veem **28 fixtures públicas**, com pesquisa, filtros, paginação, seleção e inspeção. Administradores da prévia veem as **32 fixtures fictícias**. Indicadores e relações usam o mesmo recorte da listagem.
- `recordsForAudience` projeta os dados públicos e exclui referências a alvos fora desse recorte. Inspeção, relações inversas, contagens, completude e resolução de IDs recebem a coleção explicitamente, sem fallback silencioso para o catálogo completo. O recorte público não enumera nomes, IDs ou contagens privadas. A integridade de referências fora dele é não confirmada.
- Essa projeção é uma regra **de apresentação da demonstração**. As fixtures privadas são fictícias e continuam no bundle cliente. Em produção, dados privados precisam ser excluídos no servidor, inclusive de HTML/RSC, respostas, caches e agregações. Esta versão não pode ser usada como proteção de dados reais.
- Login tem identificação, senha, exibição/ocultação, labels permanentes, ajuda, validação por campo, resumo de erro, loading, falha de identificação/senha, indisponibilidade, acesso negado e expiração. Nenhum valor é uma credencial aceita: o resultado é selecionado em “Resultado da demonstração”. Não se inventou regra de e-mail, tamanho ou força de senha.
- A senha é um input não controlado, sem `name` serializável e sem estado React. Não entra em callback, URL, log, cookie, storage ou requisição. É limpa ao enviar e ao fechar, inclusive se estiver visível como texto. A identificação só compõe a apresentação local da sessão. Não há credenciais predefinidas nem sessão persistida.
- Loading é uma prévia controlada, com conclusão e cancelamento explícitos, sem timer de autenticação, porcentagem fictícia ou promessa de requisição em andamento.
- A sessão administrativa mostra a identificação fornecida, seu caráter demonstrativo e Logout. O painel da sessão permite avaliar acesso negado e expiração. Negação por operação preserva o contexto ainda disponível; expiração/Logout limpam filtros, seleção, detalhes e operações administrativas e restauram o recorte público.
- Cadastro e edição abrem formulários de prévia com nome/descrição; exclusão apresenta confirmação. Visibilidade, publicação e sincronização mostram seu condicionamento à integração. Nenhuma dessas ações modifica fixtures ou afirma persistência, exclusão, publicação ou ingestão reais.
- O inspetor permanece aberto sob a prévia de operação, em diálogos nativos irmãos. Fechar a prévia devolve foco à ação do registro sem perder a aba/trilha de inspeção. Encerrar o contexto administrativo retira ambos.

## Arquitetura e reutilização futura

```text
src/
├── components/access/
│   ├── AccessDialog.tsx
│   ├── AuthenticationPreview.tsx
│   ├── SessionControls.tsx
│   └── access.css
├── components/knowledge-studio/AdministrativePreview.tsx
├── lib/access-presentation.ts
└── utils/access.pt-BR.json
```

O contrato compartilhado é de **apresentação**, sem dependência de Next.js, entidade de catálogo ou provedor de autenticação. Componentes de sessão e superfície modal podem ser reutilizados no MCP. `AuthenticationPreview` continua sendo apenas a prévia; uma integração real precisará fornecer mecanismo autorizado e mapear identidade/capacidades reais. Não foram inventados endpoints, JWTs, cookies, papéis de backend ou proteção por botão oculto.

Integrações locais foram feitas em `KnowledgeStudio`, `StudioDashboard`, `CatalogTable`, `RecordInspector`, consultas e catálogo pt-BR do produto. Os componentes recebem explicitamente o recorte de dados. A navegação interna, as queries e a seleção continuam funcionando; apenas a saída administrativa limpa o estado que poderia conter dados restritos.

## Acessibilidade e motion

`AccessDialog` segue o padrão nativo de `dialog.showModal()` já usado no projeto: título/descrição associados, foco inicial, página externa inerte, Escape, contenção nativa e restauração. O Login abre focado na identificação; entrada/saída administrativa reposiciona o foco no controle da nova sessão. Erros usam `aria-invalid`, `aria-describedby` e alertas; mostrar senha possui nome, estado pressionado e associação ao campo.

A entrada da superfície usa GSAP por **200ms**, lendo `--ds-duration-slow` e `--ds-motion-enter-ease`, sem paleta/tokens novos. Teclado e movimento reduzido evitam o tween; listeners, subscrição, tween e diálogo são limpos ao desmontar. Na retomada, o vórtice foi substituído pela [Modular Assembly Transition](../modular-assembly/README.md), conforme a nova decisão de produto. Trocar o contexto de acesso conclui qualquer transição pendente imediatamente, evitando reapresentar a área administrativa durante uma revelação.

Foram aplicadas as skills Emil Design Engineering, Transitions.dev e Transitions Polish e os prompts 07/10. Context7 foi consultado para os padrões de formulários React; o índice não tinha documentação específica de 19.3.1 e forneceu a documentação corrente. O guia local do Next.js também foi consultado.

## Documentos atualizados

O [briefing](../../../docs/portfolio-knowledge-service/docs/briefing.md), [briefing visual](../../../docs/portfolio-knowledge-service/docs/design-briefing-knowledge-studio.md), [requisitos e diagrama principal](../../../docs/portfolio-knowledge-service/docs/requirements_portfolio-knowledge-service.md), [política/fluxos de acesso](../../../docs/portfolio-knowledge-service/docs/access-policy.md), índice do produto e mensagens canônicas foram conciliados. KS-S01–S03 foram atualizados; KS-R19/R20, KS-S37–S41 e KS-C33–C37 complementam a rastreabilidade. Consulta pública não é mais bloqueada pelo Login no fluxo documental.

## Validação

O roteiro [validate.cjs](validate.cjs) usa o Playwright já disponível no ambiente via `PLAYWRIGHT_PATH`, sem dependência adicionada ao projeto. O [resultado anterior](evidence/validation.json) e as capturas ficam em `evidence/`. A execução da retomada fica isolada em [modular-assembly/evidence/access](../modular-assembly/evidence/access/validation.json), preservando as evidências anteriores. Roteiros atuais usam a montagem modular; o roteiro do vórtice permanece histórico. As entradas administrativas utilizam interações reais da UI.

Resultados finais da retomada:

| Verificação | Resultado |
|---|---|
| Acesso público/administrativo | 203 verificações aprovadas; sem erros JavaScript ou requisições de autenticação/mutação |
| Regressão completa | 145 verificações aprovadas; consulta, filtros, ordenação, paginação, seleção, detalhes, relações, estados e demais rotas |
| Montagem modular | 46 verificações aprovadas; cliques consecutivos, interrupções, cleanup, altura, foco e movimento reduzido |
| Temas e telas | Light/dark, desktop, tablet e mobile, incluindo 320px; sem overflow documental |
| `yarn tsc --noEmit` | Aprovado |
| `yarn eslint .` | Zero erros; quatro avisos preexistentes em `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` |
| `yarn build` | Aprovado; quatro rotas estáticas |
| Next.js DevTools / Chrome | Sem erros de configuração/runtime ou mensagens de erro na sessão inspecionada |
| `git diff --check` | Aprovado; branch `dev`, sem alterações staged ou commits automáticos |

O build anterior não tinha resultado conclusivo após a interrupção; o resultado acima é da nova execução. `package.json`, `yarn.lock`, tokens globais e as interfaces compartilhadas/Home/Portfolio AI/MCP não foram alterados. [Gravações e detalhamento da retomada](../modular-assembly/README.md).

## Pendências

Autenticação real, autorização por objeto/ação, sessões compartilhadas, revalidação, políticas de credenciais, proteção de requisições e caches, logout real, concorrência e operações de backend dependem de contratos confirmados. Homologação em dispositivos físicos e leitores de tela permanece necessária. Nada nesta demonstração comprova controle de acesso real.

Commit sugerido: `feat(knowledge-studio): adiciona consulta pública e prévia administrativa`.
