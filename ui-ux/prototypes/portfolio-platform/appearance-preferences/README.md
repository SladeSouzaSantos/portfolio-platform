# Preferências de aparência e acessibilidade

Implementação em 11/12/2026, na branch `dev`. Substitui o disclosure de pausa por um painel compartilhado. Não instala dependências nem redesenha páginas ou funcionalidades dos módulos. As evidências dos refinamentos anteriores permanecem preservadas.

## Composição e interação

O acionador de ajustes fica depois do ThemeToggle, na extremidade direita da faixa compartilhada de controles. A ordem visual e a sequência de Tab são ThemeToggle → Preferências. O painel alinha sua borda direita ao acionador, sem deslocar os controles. A largura máxima é limitada pela geometria real disponível e pelos espaçamentos existentes; viewports baixos usam rolagem interna.

O painel apresenta “Preferências de aparência”, “Personalize sua experiência visual”, ícones, descrições e dois switches: “Fundo animado” e “Reduzir movimento”. Utiliza somente cores, tipografia, raios, bordas, sombras, alvos, espaçamentos e Motion Tokens existentes. O rodapé permanece sem controle de pausa.

O painel tem semântica de diálogo **não modal**, identificado por título e descrição. Seu acionador informa `aria-haspopup`, `aria-expanded` e `aria-controls`. Switches são botões nativos com `role="switch"`, `aria-checked` e associações independentes para nome e descrição; o estado também é representado pela posição do indicador.

Enter/Espaço acionam os controles. Abrir por teclado focaliza o primeiro switch disponível; se ambos estiverem desabilitados pelo sistema, o diálogo recebe foco. Tab pode sair do painel e o fecha. Escape fecha e restaura o foco ao acionador. Clique externo fecha sem capturar a próxima interação; abrir menu ou preferências fecha a outra superfície. Conteúdo fechado fica `inert`, `aria-hidden` e invisível. Os controles mantêm cursor, hover, active e foco visível.

## Preferências e prioridades

A redução efetiva é **escolha manual OU preferência do sistema**. O sistema não é sobrescrito por uma escolha manual desligada. Quando a redução está ativa, o switch do fundo fica desligado e indisponível; seu valor individual armazenado é mantido. A descrição explica essa condição. Quando a redução vem do sistema, seu switch permanece marcado e desabilitado, com explicação da origem.

| Condição | Resultado |
|---|---|
| Redução desativada; fundo habilitado | Renderer pode animar conforme sua política existente de dispositivo e recursos |
| Redução desativada; fundo pausado | Fundo estático |
| Redução manual ou do sistema ativada | Fundo estático e efeitos decorativos interrompidos/desativados |
| Redução desativada novamente | Restaura a preferência individual do fundo, respeitando o sistema |

`portfolio-platform-ambient-paused` mantém a chave anterior, sem migração ou perda da pausa existente. `portfolio-platform-reduced-motion` armazena somente a escolha manual. A redução efetiva é recalculada, evitando salvar uma cópia desatualizada do sistema. As preferências sincronizam entre abas. Se o armazenamento for bloqueado, funcionam no documento atual, sem garantia de persistência após recarregar.

Um script estático no `head` resolve `data-reduced-motion` antes da pintura; a hidratação usa snapshots de servidor estáveis. A assinatura centralizada observa armazenamento e sistema, notifica os consumidores e remove seus listeners quando não há assinantes. O bootstrap entrega essa observação ao cliente após a primeira assinatura.

A preferência efetiva conecta o renderer, CSS, tokens, ThemeToggle, revelação de tema, indicador desktop, Home e efeitos do AI. Isso é necessário para que o novo switch reduza o movimento de toda a plataforma. As coreografias normais, o estado conversacional e o roteamento continuam preservados. Não há Theme Provider ou estado global de negócio.

O switch “Fundo animado” mantém o mecanismo acessível de pausa do movimento contínuo. A política anterior do renderer permanece: dispositivos, ponteiro, visibilidade e disponibilidade de WebGL podem manter a composição estática mesmo quando a preferência individual permite animação.

## Coreografia reutilizada

Foi inspecionada a [referência Filter do Transitions.dev](https://transitions.dev/studio.html?id=c5e2RsHyTnv), incluindo a abertura de sua prévia. `ExpandingPanelMotion` extrai a implementação GSAP existente do menu responsivo; `ResponsiveNavigationMotion` passa a ser um adaptador para o mesmo módulo. Não há duas cópias da timeline.

As preferências usam origem superior direita, superfície expandida a partir da geometria do botão, transformação dos três traços de ajustes em fechamento, revelação por opacidade/deslocamento e reversão da mesma timeline. A tipografia mantém sua escala. Uma máscara acompanha exatamente a superfície para impedir texto flutuando fora dela durante a expansão. O menu mantém sua origem à esquerda e seus tempos anteriores.

Tempos do painel: abertura por `--ds-motion-message-duration` (360 ms), fechamento por `--ds-duration-normal` (160 ms), conteúdo por `--ds-duration-fast` (120 ms), stagger limitado por `--ds-motion-stagger` (55 ms), curva `--ds-motion-enter-ease`. Cliques rápidos revertem o progresso atual. Teclado, foco, redimensionamento e redução de movimento podem finalizar a apresentação imediatamente. Disponibilidade das funções não depende do término da animação ou do carregamento do chunk GSAP.

`useGSAP`, escopo local, callbacks seguros e `revertOnUpdate` cuidam da timeline e da máscara. Listeners próprios, assinaturas e observadores existentes têm cleanup. Não há atualização de estado React a cada frame.

## Arquivos

Criados:

- `src/components/AppearancePreferences.tsx`: controlador, painel e switches.
- `src/components/ExpandingPanelMotion.tsx`: expansão compartilhada.
- `src/lib/motion-preference.ts`: redução efetiva, persistência, assinaturas e bootstrap.
- Este diretório: relatório, scripts de validação, JSON, capturas e gravação.

Removido: `src/components/AmbientMotionToggle.tsx`, substituído pelo novo painel.

Modificados:

- `Sidebar`, `ResponsiveNavigation`, `ResponsiveNavigationMotion`, `MenuIcon` e `Navigation`: composição, ordem dos controles e identificação dos participantes compartilhados.
- `ThemeToggle`, `DesktopNavigation`, `HomeEntrance`, `CareerMotionEffects` e `AssistantReply`: consumo da redução efetiva e interrupção segura, sem refinamentos visuais adicionais.
- `src/lib/ambient-preference.ts`, `ambient-renderer.ts` e `theme-transition.ts`: integração da preferência efetiva; shader e regras de tema preservados.
- `src/app/layout.tsx`: bootstrap anterior à pintura.
- `src/app/globals.css` e `src/styles/design-tokens.css`: apresentação dos switches e perfil manual de redução dos tokens existentes, mantendo fallback por media query.
- `src/utils/pt-BR.json`: textos dos controles e descrições.
- README da aplicação e índice dos protótipos.

`package.json` e `yarn.lock` não foram alterados. `RouteTransition` e o shader não foram modificados.

## Validação

| Verificação | Resultado |
|---|---|
| `yarn tsc --noEmit` | Aprovado |
| `yarn eslint .` | Sem erros; quatro avisos preexistentes no hook `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` |
| `yarn build` | Aprovado; quatro rotas e página de erro geradas |
| `git diff --check` | Aprovado |
| `validate.cjs` | 62 checks aprovados, sem erros JavaScript ou de recursos |
| `verify-polish.cjs` | 5 checks aprovados, sem erros JavaScript |
| Next.js DevTools | Sem erros de configuração ou runtime |

Chrome foi exercitado em 1440, 768, 390 e 320 px, nos dois temas, e em viewport baixo de 330 px. Os checks incluem ordem visual/teclado, geometria sem overflow, switches visíveis, foco, Escape, clique externo, persistência/reload/abas, prioridade do sistema, redução sem preferência armazenada, restauração do fundo, interrupções rápidas, máscara, menu responsivo, seis trajetos entre as quatro rotas e preservação da conversa ao mudar preferências e tema. A mesma instância de canvas é mantida entre rotas.

Os contrastes de texto medidos contra a superfície foram de pelo menos 7,57:1 no claro e 9,85:1 no escuro. Os preenchimentos ativos e as bordas dos controles superaram 3:1. Nas amostras da máscara, a diferença máxima entre o recorte e a superfície foi inferior a 0,02 px. São medições locais, sem garantia de FPS ou certificação de conformidade completa da aplicação.

`validation-results.json` e `polish-results.json` preservam resultados e amostras. `*-light.png` e `*-dark.png` mostram o painel em repouso. [Gravação curta](appearance-preferences.webm) mostra abertura, fechamento, temas e redução de movimento; não foi desacelerada artificialmente.

Os scripts usam Node e a instalação de Playwright já disponível no ambiente (`PLAYWRIGHT_PATH`), sem dependência adicionada ao projeto. Executar com o servidor em `localhost:3000`, sem build simultâneo. Os protótipos permanecem fora da aplicação, da descoberta do Tailwind e da análise de TypeScript/ESLint.

Limitações: não foram testados Safari, Firefox, aparelhos físicos ou leitor de tela real. Armazenamento bloqueado foi validado como preferência de sessão. Os testes não substituem homologação com tecnologias assistivas.

Sugestão de commit:

```text
feat(preferencias): adiciona painel de aparência e acessibilidade

Reutiliza a expansão GSAP do menu e persiste as preferências de fundo
e movimento, respeitando o sistema sem perder a escolha individual.
```

Nenhum commit, merge ou push executado.
