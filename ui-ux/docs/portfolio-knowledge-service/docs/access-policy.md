# Política de acesso — consulta pública e administração

Decisão de UI/UX atualizada em **13/12/2026**, conforme solicitação do produto. Complementa o [briefing](briefing.md) e os [requisitos](requirements_portfolio-knowledge-service.md); não comprova a existência de autenticação, autorização ou endpoints.

| Contexto | Consulta | Operações |
|---|---|---|
| Visitante | Apenas registros e atributos públicos; busca, filtros, paginação, inspeção e relações públicas | Login disponível; sem mutações |
| Administrador autenticado e autorizado — integração futura | Somente objetos e atributos permitidos pelo servidor, incluindo privados quando autorizados | Cadastro, edição, exclusão, visibilidade, publicação e sincronização somente quando suportados e autorizados |
| Prévia administrativa atual | Fixtures fictícias completas; identidade de apresentação fornecida na própria interface | Formulários e confirmações ilustrativos; nenhuma mutação ou sessão real |

## Fluxo de consulta

Entrada → recorte público → indicadores, listagens e inspeção → navegação entre áreas. Login não é uma barreira para o catálogo público. O mesmo recorte governa totalizadores, pesquisa, seleção, detalhes, referências, evidências e relações inversas. Um registro público não permite descobrir metadados privados por uma associação.

No ambiente integrado, o servidor deverá excluir conteúdo não autorizado de respostas, HTML/RSC, caches públicos, previews e agregações. Filtragem no cliente não é proteção. As fixtures privadas da demonstração são fictícias e continuam no bundle; essa implementação não pode receber dados privados reais.

## Fluxo de entrada administrativa

Login → identificação e senha → validação de preenchimento → mecanismo autorizado futuro → verificação de capacidades e objetos permitidos → apresentação administrativa. Formato de identificação, regras de senha, papéis, duração/renovação de sessão e protocolos dependerão dos contratos reais, sem inferir e-mail obrigatório ou aceitar credenciais fixas.

Na prévia atual, não há comparação de credenciais. O usuário escolhe um resultado ilustrativo: entrada, erro, indisponibilidade, acesso negado, expiração ou carregamento. A senha fica somente no campo DOM, sem `name` serializável, sem estado React, callback, log, URL ou armazenamento; é limpa no envio e descartada ao fechar. O carregamento é um estado controlado com conclusão/cancelamento explícitos, sem timer de autenticação ou requisição fictícia.

## Acesso negado, expiração e Logout

- Acesso negado a uma operação não implica que toda a sessão expirou: manter a consulta ainda permitida e informar a negação com segurança.
- Expiração ou revogação efetiva exigirá retirar conteúdo administrativo, encerrar operações pendentes, invalidar caches autorizados e retornar ao recorte público. Conteúdo privado não deve reaparecer por histórico ou resposta atrasada.
- Logout deverá invalidar a sessão pelo mecanismo compartilhado real, quando definido. A prévia atual apenas encerra seu estado local, limpa filtros/seleção administrativos, detalhes e operações abertas e restaura a apresentação pública.
- Retentativa de Login não recupera senha. Não há persistência da sessão demonstrativa; recarregar a aplicação volta ao visitante.

## Preparação para Knowledge Studio e MCP

`src/lib/access-presentation.ts` define estados e callbacks de **apresentação**, independentes do catálogo. `SessionControls`, `AuthenticationPreview` e `AccessDialog` ficam em componentes compartilhados. O MCP não foi alterado nem recebeu uma sessão fictícia compartilhada.

A futura integração deverá fornecer identidade, estado de sessão e capacidades confirmados por um adaptador autorizado. Provedor de identidade, cookies/tokens, proteção de requisições, logout compartilhado, renovação, tratamento de 401/403 e política de revogação permanecem decisões de backend. Os tipos de apresentação não são DTOs nem contratos de autenticação.

```mermaid
flowchart TD
    A[Entrar no Knowledge Studio] --> P[Consultar recorte público]
    P --> L{Solicitar administração?}
    L -- Não --> P
    L -- Sim --> F[Login acessível]
    F --> D{Ambiente demonstrativo?}
    D -- Sim --> V[Escolher resultado ilustrativo sem verificar credenciais]
    D -- Não: integração futura --> B[Autenticar e autorizar no servidor]
    V --> R{Resultado}
    B --> R
    R -- Erro ou indisponibilidade --> F
    R -- Negado --> N[Informar negação e manter consulta permitida]
    N --> P
    R -- Permitido --> M[Administração no escopo autorizado]
    M --> O[Operações suportadas e autorizadas]
    O --> M
    M --> E{Logout ou sessão expirada?}
    E -- Sim --> C[Retirar contexto administrativo e limpar estado restrito]
    C --> P
    E -- Não --> M
```
