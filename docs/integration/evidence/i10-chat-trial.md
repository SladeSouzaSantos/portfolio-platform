# I-10 · Fluxo conversacional em TEST

20/12/2026. Portfolio Platform `dev@10e75a7`. Portfolio AI `b2bb933`, MCP `3ded6b0` e Knowledge `101ade3`. Consulte a [auditoria de corpus, Tools e sessões](../portfolio-ai-public-i10.md).

## O que foi exercitado

O [componente do ensaio](../../../src/components/portfolio-ai/ConversationTrial.tsx) reaproveita o layout, o compositor, as bolhas, o feedback de processamento, a cópia e o motion do assistente. Histórico e rascunho ficam em memória na página. O conteúdo retornado é texto, renderizado sem interpretar HTML. Cancelamento invalida a espera e impede respostas tardias de entrar em outra conversa. Uma resposta de desfecho incerto exige Nova conversa antes de novo envio.

No Next descartável, a [fixture](../../../tests/fixtures/portfolio-ai-chat.ts) vincula cada visita a um cookie efêmero e o BFF valida a propriedade do handle. O transporte usa o I-05.3 com respostas determinísticas e delays em memória. O Session-Id Java é gerado pelo adapter e fica fora da interface. A fixture só funciona no loopback com origem fixada e não faz chamadas ao AI ou a serviços externos. O produto mantém a demonstração original.

## Resultados

| Verificação | Resultado |
|---|---|
| Testes direcionados | 12 passaram, incluindo 4 casos novos de fronteira de TEST. Verificados dois visitantes, duas conversas de um visitante, chaves de memória separadas, validação UTF-16, expiração, indisponibilidade, resposta inválida, timeout, cancelamento e fechamento concorrente |
| Playwright | 1440 px claro e 390 px escuro com movimento reduzido. Verificados entrada vazia e acima do limite sem POST, texto completo com marcação inerte, histórico, correlação, timeout, indisponibilidade, resposta inválida, cancelamento, descarte de resposta tardia, recuperação e Nova conversa |
| Corpus vigente | Uma geração ativa, 392 documentos e 545 chunks em consulta agregada READ ONLY. 28 projetos projetados, zero fontes públicas e zero de 47 documentos de origem publicados na área documental |
| Qualidade | ESLint direcionado, TypeScript, build e `git diff --check` passaram. A inspeção de 26 JS, sete HTML e 34 RSC não encontrou a rota nem os marcadores pesquisados da fixture. O produto compilou somente a página demonstrativa do Portfolio AI |
| Serviços e dados | Java e catálogos persistentes ficaram fora da execução conversacional. A leitura agregada não acionou ingestão ou inferência. Instância e pasta transitórias removidas |

Executar a matriz offline na raiz do Platform.

```powershell
node --conditions=react-server --import ./tests/bff/register-server-only.mjs --test tests/bff/portfolio-ai*.test.mts
```

O Playwright rodou em uma cópia de aplicação transitória em diretório ignorado, com o handler de TEST em `/api/chat-trial`. Para o caso de chegada tardia, o transporte do navegador entregou uma resposta após o cancelamento de propósito. O componente a descartou. Isso comprova a proteção da apresentação, sem afirmar interrupção remota.

## Limites

O chat real continua desabilitado. A próxima decisão é aprovar a fronteira Java pública baseada em projeções autorizadas, com política de recuperação, Tools públicas, titularidade, retenção da memória e orçamento distribuído. As evidências do Knowledge Studio e dos 17 contratos MCP foram reutilizadas. As homologações de identidade e execução real de Tools seguem seu checkpoint anterior.
