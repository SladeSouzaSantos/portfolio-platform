# Contratos observados — Portfolio Knowledge Service

Baseline dos contratos internos: `pos-ia` em `27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1`, com Java 25, Quarkus 4.0.1 e PostgreSQL 18. A listagem pública tem revisão própria em `pos-ia`. [Baseline e limites da inspeção](../README.md) · [Resource fixado em `d57bec0`](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/d57bec0d1f6c067de8b440b090c3bb4b4e8aed14/src/main/java/dev/knowledge/catalog/resource/PublicProjectResource.java).

## Disponibilidade e confiança

`CatalogResource` e `KnowledgeDocumentResource` dependem de `knowledge.local-api.enabled=true`; Admin depende de `knowledge.admin-api.enabled=true`. São condições **de build** (`@IfBuildProperty`), não um switch de runtime no BFF. Ambas desabilitadas por padrão/PROD, habilitadas em DEV/TEST. Admin exige `@RolesAllowed("admin")`; Basic Auth e usuários embarcados existem apenas em DEV/TEST. Não há endpoints de Login, Logout, refresh de token ou SSO no repositório.

Catalog/Document são APIs internas locais, sem autorização pública por objeto observada. Seu acesso sem Login no laboratório não as torna um contrato público seguro. `visibility` dos projetos descreve acesso ao código; detalhes de projeto privado continuam descritivos, com URL de repositório mascarada. A política do Studio exige registros/atributos/relacionamentos públicos e demanda contrato adicional.

## Catalog API

Todos os caminhos abaixo são GET sob `/api/v1/catalog`, retornam JSON e estão declarados no [CatalogResource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/catalog/resource/CatalogResource.java). Os [DTOs](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/catalog/dto/CatalogDtos.java) e o [CatalogService](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/catalog/service/CatalogService.java) preservam semântica própria; não são os modelos das fixtures do Studio.

| Caminho | Entrada adicional | Retorno |
|---|---|---|
| `/summary` | — | `Overview`: profiles, projects, experiences, educations, courses, completedCourses, courseTracks, providers, cataloguedSkills, skillVocabulary, technologies, semanticRelations |
| `/projects` | page, size | `Page<ProjectSummary>`: id, name, nature, role, visibility, verificationStatus, technologies |
| `/projects/{id}` | id | `ProjectDetails`: descrição, sourceType, tecnologias e links, com repositório/sourceUrl nulos se código não público |
| `/experiences` | page, size | `Page<ExperienceSummary>`: organização, cargo, meses, currentAsOf, áreas e tecnologias |
| `/experiences/{id}` | id | `ExperienceDetails`: resumo, relações de projetos e fonte pública restrita pelo Service |
| `/educations` | page, size | `Page<EducationSummary>`: nível, instituição/emissor, status, datas parciais e evidenceKind |
| `/educations/{id}` | id | `EducationDetails`: competências e limitações, sem presumir conclusão |
| `/courses` | page, size | `Page<CourseSummary>`: provider, status, verification, hours e evidenceVisibility |
| `/tracks` | page, size | `Page<TrackSummary>`: id, name, focus, completedCourses |
| `/tracks/{id}/completed-courses` | id, page, size | `Page<CourseDetails>`: curso concluído e habilidades |
| `/courses/statistics` | — | `CourseStatistics`: total, byProvider, byTrack por nome, byTrackId e limitation |
| `/technologies` | page, size | `Page<TechnologySummary>`: id, name |
| `/skills` | page, size | `Page<SkillSummary>`: id, name, catalogued; vocabulário completo difere do índice curado |
| `/semantic-relations` | page, size | `Page<SemanticEdge>`: origem, destino, relation e description |
| `/technologies/evidence` | name | `TechnologyEvidence`: claims por projeto/experiência, fontes e associações conceituais |
| `/skills/evidence` | name | `SkillEvidence`: referências por contexto e limitation |

`Page<T>={page,size,total,items}`; page zero-based de 0 a 10000, size de 1 a 100, defaults 0/50. ID/name nas consultas aplicáveis: não vazio, até 200 caracteres. Um detalhe inexistente é 404, não vazio válido. Não há busca textual, ordenação solicitável, filtro genérico de visibilidade/qualidade ou detalhe genérico para todas as coleções.

Os totais de Overview são globais do catálogo. `cataloguedSkills` e `skillVocabulary` não são a mesma unidade. Cursos contam IDs únicos; total não é soma de trilhas sobrepostas. Ausência de vínculo não prova ausência de habilidade.

**Revisão pública obrigatória:** EvidenceSource contém `sourceKey,type,url,path,note`; claims podem incluir nomes/IDs de registros não públicos. `CatalogService` não aplica um recorte público uniforme a essas projeções ou aos totais. Não encaminhar esses DTOs integralmente ao navegador, ao MCP público ou ao corpus público.

## Listagem pública de projetos (I-04)

`GET /api/v1/public/projects` devolve `application/json` com `Cache-Control: no-store`. O resource permite leitura sem credenciais e depende de `knowledge.public-projects-api.enabled=true` na construção do serviço. A configuração padrão é `false`. A disponibilização pelo BFF e a homologação do perfil PROD são etapas posteriores.

- `visibility` continua descrevendo o acesso ao código-fonte. `portfolio_published` descreve a autorização para publicar `id` e `name` do registro. Um projeto com código privado pode ser publicado após revisão explícita desses dois campos.
- Flyway V7 adiciona a coluna com `NOT NULL DEFAULT false`. Registros anteriores e novos começam retidos. A aprovação exige revisão dos valores visíveis, inclusive de slugs que possam revelar informações privadas. O fluxo operacional de publicação de registros reais permanece pendente.
- `page` usa índice de 0 a 10000, com padrão 0. `size` aceita de 1 a 100, com padrão 50. A ordenação é por `id`. O filtro de publicação antecede a contagem e a paginação, que compartilham o mesmo snapshot da transação de leitura. Uma página além do último item retorna `items: []` e mantém o `total` de publicados.
- A lista de campos permitidos é `page`, `size`, `total` e `items`, com `id` e `name` por item. URLs, repositórios, visibilidade de código, fontes, descrições, vínculos e metadados internos ficam fora do contrato. Este recorte oferece somente a listagem.

```json
{
  "page": 0,
  "size": 1,
  "total": 2,
  "items": [{ "id": "projeto-sintetico-02", "name": "Projeto sintético 02" }]
}
```

### Adapter BFF público

`knowledge.public.projects` fixa o `GET /api/v1/public/projects` para a origem HTTPS do Knowledge validada no servidor. A requisição admite somente `page` e `size`, com corpo ausente, `cache: no-store`, redirecionamento bloqueado e credenciais omitidas. A entrada BFF começa em 1 e o Java recebe o índice da página a partir de 0. [Allowlist de operações](../../../src/server/http/upstreams.ts).

O adapter exige HTTP 200 com JSON, campos exatos da página e de cada item, identificadores únicos na página e `total` inteiro seguro e não negativo. Exige que `page` e `size` correspondam à consulta e que a página tenha exatamente a quantidade esperada pelo total publicado. Entrega `{ page, size, total, hasNext, items }` com apenas `id` e `name` por item. O limite de navegação respeita o último índice aceito pelo Java. A ordem por ID vem do serviço. [Validador público](../../../src/server/knowledge/public-projects.ts).

As falhas usam os códigos e traduções existentes do catálogo `integration.pt-BR.json`. A rota de mesma origem `GET /api/knowledge/public/projects` foi acrescentada no I-07. O cliente continua bloqueado por padrão e só encaminha essa operação no `next dev`, com `BFF_ENV=dev` e `BFF_KNOWLEDGE_PUBLIC_PROJECTS_DEV_ENABLED=true`. A rota aceita apenas `page` e `size` e envia `Cache-Control: no-store` também nos erros. [Evidências do I-04](../evidence/i04-public-projects.md) · [Homologação BFF em DEV](../evidence/i05-knowledge-public-dev.md) · [Ensaio ponta a ponta](../evidence/i07-knowledge-studio-dev.md).

### Projetos públicos v2

`GET /api/v2/public/projects` preserva o conjunto de registros publicados e inclui resumo funcional, natureza, tipo de aplicação e tecnologias quando aprovados. A página expõe o total público, o total filtrado e as opções públicas de tecnologia. `GET /api/v2/public/projects/{id}` inclui descrição técnica e links autorizados, com o mesmo 404 para registros inexistentes e retirados. A lista aceita `q`, `nature`, `technology`, `quality`, `order`, `page` e `size`. Busca literal sem distinção de maiúsculas e acentos usuais do português, filtros e ordenação são aplicados no PostgreSQL antes da paginação. O ID desempata a ordenação.

O Next oferece `GET /api/knowledge/public/projects/v2` na mesma origem. A variante `?id=…` consulta o detalhe. O BFF recebe página iniciada em 1, valida parâmetros e projeções em runtime e usa `no-store` também nas falhas. A UI reutiliza filtros, tabela, paginação e o comportamento de foco do inspetor. Campos adicionais sem revisão aparecem como indisponíveis. O contrato v1 continua independente. [Homologação e etapas para ativação](../evidence/i07-public-projects-v2.md).

O [perfil MCP do I-10](../evidence/i10-public-projects-java-test.md) reutiliza v1 para a listagem mínima e v2 para os detalhes. Cada Tool consulta a projeção vigente, com filtro de publicação no Knowledge. Ausência, retirada ou falta de publicação têm a mesma resposta 404 `application/problem+json` com `RESOURCE_NOT_FOUND`. Nenhuma migration ou mudança no contrato v1/v2 foi necessária.

### Experiências profissionais e formação acadêmica

O Knowledge fornece `GET /api/v1/public/experiences` e `GET /api/v1/public/education`, com detalhe em `/{id}` e o leitor JDBC restrito compartilhado com Projetos. A V9 cria duas tabelas vazias de valores revisados e duas views com barreira de segurança. Cada registro exige aprovação e publicação explícitas. As views não incluem fontes, caminhos, evidências, emissores internos ou níveis de comprovação.

A lista aceita `page`, `size`, `q`, `filter`, `tag` e `order`. A pesquisa é literal e ignora caixa e acentos usuais do português. `filter` seleciona área de atuação na experiência ou situação acadêmica na formação. `tag` seleciona tecnologia ou competência associada. Publicação, filtros e totais são calculados antes da paginação. As opções de filtro vêm somente do catálogo publicado. O detalhe tem o mesmo 404 para retirada e inexistência e usa `no-store`, assim como a listagem.

A experiência preserva datas e a referência temporal de um vínculo em curso. Um projeto relacionado exige aprovação da associação, vínculo existente e projeto público no momento da consulta. A formação distingue conclusão registrada de previsão e mantém a semântica do status do catálogo. O modelo interno não oferece data de início da formação para esta projeção. As competências aparecem como associações à formação, sem atribuição de proficiência.

O Next fornece `GET /api/knowledge/public/career/experiences` e `GET /api/knowledge/public/career/education`, com detalhe por `?id=…` e páginas iniciadas em 1. A opção local `BFF_KNOWLEDGE_PUBLIC_CAREER_DEV_ENABLED` requer HTTPS verificado. Ela e a opção Java `knowledge.public-career.enabled` são desligadas por padrão e foram habilitadas apenas na [configuração local homologada em DEV](../evidence/i07-public-career-dev.md).

### Cursos, competências e tecnologias

O Knowledge fornece `GET /api/v1/public/courses` e `GET /api/v1/public/competencies`, com detalhe por `/{id}`. A V10 cria aprovações separadas, vazias por padrão, e duas views de leitura restrita. Cursos podem devolver instituição, situação, horas e trilhas aprovadas. Data de conclusão, certificação e evidência são opcionais. O certificado exige aprovação de título, curso concluído e evidência pública verificada na origem. A conclusão ou o indicador documental, isoladamente, não gera uma certificação.

O catálogo de competências e tecnologias exige um vínculo existente com o perfil e aprovação expressa do registro. Termos de vocabulário, semântica e vínculos indiretos não bastam. Uma associação no detalhe exige aprovação, vínculo de origem vigente e destino público em Projetos, Experiências, Formação ou Cursos. O contrato distingue associação declarada, estudo, aplicação prática e aplicação profissional. A categoria da tecnologia exige que a classificação aprovada continue consistente na origem. O contrato não inclui níveis de proficiência.

Os GET de lista aplicam pesquisa literal, filtros, ordenação estável e facetas ao conjunto publicado antes de paginar. O filtro principal seleciona situação do curso ou tipo do registro. O segundo seleciona trilha ou contexto. O Next serve a lista e o detalhe por `/api/knowledge/public/learning/{courses|competencies}` e `?id=…`. Os opt-ins `knowledge.public-learning.enabled` e `BFF_KNOWLEDGE_PUBLIC_LEARNING_DEV_ENABLED` ficam desligados por padrão e foram habilitados na [configuração local homologada em DEV](../evidence/i07-public-learning-dev.md).

### Snapshot para RAG público em TEST

O I-10 introduz um [contrato de snapshot segregado](public-project-snapshot.md) baseado somente nos campos e relações aprovados da projeção de projetos v2. O certificado e o papel JDBC são distintos dos consumidores internos e administrativos. A validação de vigência protege contra reuso de versões retiradas. A V13 fica em localização Flyway opt-in. Nenhuma rota do Studio ou contrato interno foi alterado.

## Adapter I-05.1

O [adapter server-side](../../../src/server/knowledge/projects.ts) implementa apenas a leitura paginada de projetos com o contrato fixado acima. A entrada do BFF é 1-based, com padrões 1/50 e limites de 1 a 10001 para página e 1 a 100 para tamanho. O [registro de operações](../../../src/server/http/upstreams.ts) serializa somente `page` e `size` para o GET fixo. O Java recebe a página zero-based.

O adapter valida em runtime os metadados da página, o total inteiro representável e os campos de `ProjectSummary`, incluindo `verificationStatus` anulável. A projeção interna devolve `page`, `size`, `hasNext` e itens com apenas `id` e `name`. `hasNext` indica uma página adicional permitida pelos limites do contrato. O valor é derivado do total interno e continua sujeito à política de visibilidade antes de qualquer publicação. Campos extras, o total bruto e metadados de origem ficam fora da projeção. `visibility` não é usada como política de acesso ao registro.

As [fixtures e os testes automatizados](../../../tests/bff/knowledge-projects.test.mts) exercitam o transporte já limitado de I-02, correlação, paginação, erros e cancelamento. A chamada padrão usa o cliente BFF que devolve `INTEGRATION_DISABLED`. A implementação não registra rota nem conecta o adapter à interface. Os códigos existentes usam o catálogo `integration.pt-BR.json`.

## Administração observada

São 31 Resources e 135 declarações de operações HTTP no grupo administrativo. Esta tabela foi extraída das anotações das fontes fixadas; não é OpenAPI gerado nem teste de endpoint em execução.

| Recurso sob `/api/v1/admin` | Lista / detalhe | POST | PUT | DELETE + version | Filtro adicional | Declarações |
|---|---|---|---|---|---|---|
| `course-providers` | GET / GET `{id}` | sim | sim | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/resource/CourseProviderResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/dto/CourseProviderDtos.java) |
| `courses` | GET / GET `{id}` | sim | sim | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/resource/CourseResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/dto/CourseDtos.java) |
| `course-skills` | GET / GET `{id}` | sim | — | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/resource/CourseSkillResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/dto/CourseSkillDtos.java) |
| `course-track-items` | GET / GET `{id}` | sim | — | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/resource/CourseTrackItemResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/dto/CourseTrackItemDtos.java) |
| `course-tracks` | GET / GET `{id}` | sim | sim | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/resource/CourseTrackResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/dto/CourseTrackDtos.java) |
| `education-coursework` | GET / GET `{id}` | sim | sim | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/resource/EducationCourseworkResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/dto/EducationCourseworkDtos.java) |
| `education-limitations` | GET / GET `{id}` | sim | sim | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/resource/EducationLimitationResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/dto/EducationLimitationDtos.java) |
| `educations` | GET / GET `{id}` | sim | sim | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/resource/EducationResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/dto/EducationDtos.java) |
| `education-skills` | GET / GET `{id}` | sim | — | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/resource/EducationSkillResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/dto/EducationSkillDtos.java) |
| `track-skills` | GET / GET `{id}` | sim | — | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/resource/TrackSkillResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/academic/dto/TrackSkillDtos.java) |
| `experience-areas` | GET / GET `{id}` | sim | — | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ExperienceAreaResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ExperienceAreaDtos.java) |
| `experience-evidence` | GET / GET `{id}` | sim | sim | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ExperienceEvidenceResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ExperienceEvidenceDtos.java) |
| `experience-note-evidence` | GET / GET `{id}` | sim | — | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ExperienceNoteEvidenceLinkResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ExperienceNoteEvidenceLinkDtos.java) |
| `experience-notes` | GET / GET `{id}` | sim | sim | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ExperienceNoteResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ExperienceNoteDtos.java) |
| `experience-projects` | GET / GET `{id}` | sim | — | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ExperienceProjectResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ExperienceProjectDtos.java) |
| `experience-skills` | GET / GET `{id}` | sim | — | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ExperienceSkillResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ExperienceSkillDtos.java) |
| `experience-technology-evidence` | GET / GET `{id}` | sim | — | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ExperienceTechnologyEvidenceLinkResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ExperienceTechnologyEvidenceLinkDtos.java) |
| `experience-technologies` | GET / GET `{id}` | sim | sim | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ExperienceTechnologyResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ExperienceTechnologyDtos.java) |
| `experiences` | GET / GET `{id}` | sim | sim | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ProfessionalExperienceResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ProfessionalExperienceDtos.java) |
| `project-evidence` | GET / GET `{id}` | sim | sim | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ProjectEvidenceResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ProjectEvidenceDtos.java) |
| `project-note-evidence` | GET / GET `{id}` | sim | — | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ProjectNoteEvidenceLinkResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ProjectNoteEvidenceLinkDtos.java) |
| `project-notes` | GET / GET `{id}` | sim | sim | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ProjectNoteResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ProjectNoteDtos.java) |
| `projects` | GET / GET `{id}` | sim | sim | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ProjectResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ProjectDtos.java) |
| `project-skills` | GET / GET `{id}` | sim | — | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ProjectSkillResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ProjectSkillDtos.java) |
| `project-technology-evidence` | GET / GET `{id}` | sim | — | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ProjectTechnologyEvidenceLinkResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ProjectTechnologyEvidenceLinkDtos.java) |
| `project-technologies` | GET / GET `{id}` | sim | sim | sim | `ownerId` | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/resource/ProjectTechnologyResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/professional/dto/ProjectTechnologyDtos.java) |
| `profiles` | GET / — | — | — | — | — | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/resource/AdminProfileResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/dto/AdminProfileDtos.java) |
| `audit` | GET / — | — | — | — | — | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/resource/CatalogAuditResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/dto/AdminVocabularyDtos.java) |
| `skills` | GET / GET `{id}` | sim | sim | sim | — | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/resource/SkillResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/dto/AdminVocabularyDtos.java) |
| `technologies` | GET / GET `{id}` | sim | sim | sim | — | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/resource/TechnologyResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/dto/AdminVocabularyDtos.java) |
| `technology-skills` | GET / GET `{id}` | sim | sim | sim | — | [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/resource/TechnologySkillResource.java) / [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/admin/dto/AdminVocabularyDtos.java) |

Todos os recursos administrativos têm paginação de lista `page,size` e role `admin`. Nos Resources que oferecem `ownerId`, ele filtra a entidade-pai correspondente (perfil, projeto, experiência, formação, curso ou trilha, conforme o Service); **não identifica o usuário autenticado e não é autorização de tenant**.

### Comandos, limites e invariantes

- POST retorna 201 + View/Location; PUT por ID retorna View; DELETE com query `version` retorna 204. Não existe PATCH geral, exclusão em lote, desfazer ou idempotency key observados. Relações sem PUT precisam do fluxo suportado pelo domínio, não de endpoint inventado.
- Updates e deletes verificam versão atual. `version` é Long não negativo; não substituir por timestamp/ETag presumido. IDs são strings (slugs importados e UUIDs de criação), não índices numéricos. Valide integridade numérica ao converter Long para número JavaScript.
- Services administrativos usam transação, locks e validações de referências/duplicidade. Importados/protegidos podem negar edição ou exclusão com `RESOURCE_PROTECTED`; referências podem resultar em `RESOURCE_IN_USE`. Admin não significa poder editar todo registro.
- Vocabulário: nomes até 160 caracteres; skill inclui `catalogued`. Associação technology-skill usa IDs e descrição até 2000; `basis` é definido pelo domínio.
- Projetos: Create exige profileId, name/role, nature, visibility, applicationType e resumos funcional/técnico. Update exige campos próprios e version; proveniência, syncEligible, verificationStatus e adminCreated são leitura. `nature` usa valores minúsculos study/unknown/personal/professional/contribution; não reutilizar enum MCP uppercase como DTO de escrita.
- Experiência: profileId/organization/role/startMonth; datas administrativas são LocalDate. startMonth/endMonth exigem primeiro dia do mês; endMonth e currentAsOf têm regras de período. O catálogo de leitura usa AAAA-MM: não inventar dia em exibição.
- Formação: nível/status e datas AAAA-MM ou AAAA-MM-DD, com validação de coerência pelo Service. Curso: profileId/providerId/title/status, horas opcionais não negativas até 100000. Verificação e visibilidade de evidência não são campos de edição no DTO de curso.
- Evidência: pai, sourceKey, tipo e referência URL/path/note. Tipos previstos: documentation, configuration, portfolio_record, source_code, test, other. Pelo menos referência ou nota; URL HTTP(S) válida não comprova autorização de publicação.
- Claims de tecnologia usam projectId/experienceId, technologyId e declaredKind. O usuário não pode promover evidenceLevel/usage arbitrariamente. Vínculos claim-evidence exigem mesmo pai; associação não se torna competência verificada.
- Strings, campos opcionais, enums e constraints exatos estão nos DTOs vinculados por linha. Não serializar View inteiro como Update: isso incluiria campos somente leitura e privados.
- Projetos/experiências criados e revisados geram fonte manual e auditoria no próprio serviço. Operações compostas em vários Resources não formam uma transação distribuída única; uma falha pode deixar apenas parte dos vínculos criados.

## Auditoria, fontes e documentos

### Resumo do Dashboard visitante (I-07)

`GET /api/v1/public/summary` usa as sete views públicas existentes sob o papel `knowledge_studio_reader`. Uma instrução SQL calcula todas as contagens no mesmo snapshot de leitura. O BFF usa a operação fixa `knowledge.public.summary` por HTTPS. O navegador consulta `GET /api/knowledge/public/summary` na mesma origem, sem filtros ou destino fornecido pelo cliente. Java e BFF respondem com `Cache-Control: no-store`. [Isolamento de transações no PostgreSQL 18](https://www.postgresql.org/docs/18/transaction-iso.html).

| Campos | Unidade e escopo |
| --- | --- |
| `projects`, `experiences`, `education`, `courses`, `sources`, `documents` | Linhas visíveis das respectivas projeções públicas. `documents` mede documentos com metadados publicados. |
| `completedCourses`, `coursesWithCertificate` | Cursos públicos concluídos e, dentro desse conjunto, cursos com título de certificação efetivamente aprovado na V10. |
| `tracks` | Nomes distintos de trilha presentes nos cursos publicados, a mesma unidade oferecida pelos filtros de cursos. |
| `skills`, `technologies`, `competencyRelations` | Contagens por tipo e soma dos contextos públicos vigentes. Cada contexto combina competência ou tecnologia, destino e base do vínculo. |

O DTO contém somente inteiros seguros e não negativos, inclusive zeros confirmados. O BFF rejeita campos extras, subdivisões incoerentes e respostas inválidas, com mensagem pt-BR de erro em vez de totais fictícios. Retirar a publicação de um destino suprime as relações que dependem dele na próxima leitura. O contrato não inclui revisão do corpus, anexos, histórico, cobertura de evidências, auditoria ou estado do RAG.

O opt-in Java `knowledge.public-summary.enabled` e o opt-in BFF `BFF_KNOWLEDGE_PUBLIC_DASHBOARD_DEV_ENABLED` partem de `false`. A operação reutiliza a V12 já homologada e não requer nova migration, tabela ou permissão.

O resumo está ativo e homologado em DEV nas duas fronteiras. As 12 contagens conferiram com as sete listagens e seus detalhes públicos. Os zeros de Fontes, Documentos e cursos com título de certificação publicado são resultados válidos do catálogo vigente. [Homologação em DEV](../evidence/i07-public-dashboard-dev.md).

### Metadados públicos de documentos (I-07)

`source_documents` guarda documentos de origem e declarações administrativas, com caminho, hash e conteúdo base64. Os documentos derivados para ingestão são projeções do catálogo existente. O snapshot interno reúne esses documentos para o Portfolio AI e contém texto e metadados próprios de consumo. Chunks são segmentos produzidos na ingestão e embeddings são suas representações vetoriais armazenadas no índice. Contagem, revisão e hash do snapshot descrevem o corpus interno e ficam na superfície mTLS existente.

O catálogo visitante da V12 consulta somente metadados aprovados. O Knowledge consolidado oferece `GET /api/v1/public/documents` e `GET /api/v1/public/documents/{id}` com opt-in `knowledge.public-documents.enabled`. O navegador usa `GET /api/knowledge/public/documents` na mesma origem e pede detalhe com `id`. O BFF aceita somente a operação fixa `knowledge.public.documents` via HTTPS e converte a paginação pública de base 1 para a base 0 do Java. Lista e detalhes têm `Cache-Control: no-store`.

| Leitura | Campos públicos |
| --- | --- |
| Lista | `page`, `size`, `total`, `catalogTotal`, `classifications`, `items`. O BFF acrescenta `hasNext`. |
| Item | Identificador público independente, título e classificação `documentation` ou `reference`. |
| Detalhe | `entry`, resumo aprovado opcional e relações aprovadas com `type`, `id` e `name`. O BFF normaliza detalhes ausentes ou retirados para HTTP 404 com `PUBLIC_DOCUMENT_NOT_FOUND`. |

A busca pesquisa somente título e resumo aprovados. O filtro por classificação e a ordenação por título ou ID operam sobre a projeção, antes da paginação. Cada registro parte de `published=false`. A revisão vincula os metadados à versão da origem, usando um hash que permanece interno. As declarações administrativas são excluídas por regra. Uma relação exige aprovação própria, origem documental nativa e destino publicado em Projetos, Experiências, Formação ou Cursos. Retirar o destino suprime a relação. Retirar o documento suprime a lista e o detalhe correspondentes.

O papel público recebe somente `SELECT` na view `public_studio_document_projection` quando a ativação for autorizada. Identificadores de origem, caminhos, URLs, hashes, arquivos, conteúdo e detalhes de ingestão permanecem fora do contrato. A aba apresenta os metadados aprovados e o estado vazio real quando a consulta retorna zero. O snapshot interno conserva seu contrato e sua autorização.

A V12 e a leitura restrita já estão ativas em DEV. O Java e o BFF retornam HTTP 200 com zero itens, por decisão de privacidade. O acesso direto a um documento interno recebe o mesmo contrato HTTP 404 de um ID inexistente. Os opt-ins versionados continuam desligados por padrão. [Evidência de DEV](../evidence/i07-public-documents-dev.md).

### Projeção visitante de fontes e evidências (I-07)

O Knowledge consolidado oferece `GET /api/v1/public/sources` e `GET /api/v1/public/sources/{id}` com a V11 e opt-in `knowledge.public-sources.enabled`. O BFF resolve esses destinos fixos pela operação `knowledge.public.sources`. O navegador utiliza somente `GET /api/knowledge/public/sources` na mesma origem e pede detalhe com `id`. O BFF valida DTOs, rejeita chaves extras e converte a página visitante (base 1) para a página Java (base 0). As respostas do fluxo usam `Cache-Control: no-store`.

| Leitura | Contrato público |
|---|---|
| Lista | `page`, `size`, `total`, `catalogTotal`, `classifications`, `owners`, `items`. O BFF também informa `hasNext`. |
| Registro | `id`, `title`, `summary` opcional, `ownerType`, `originType`, `classification`. |
| Detalhe | `entry`, `url` HTTPS opcional e `relations` com `type`, `id`, `name`. Detalhes retirados ou ausentes retornam 404, com `PUBLIC_SOURCE_NOT_FOUND` no BFF. |
| Consulta | `q` pesquisa apenas título e resumo publicados, sem distinção de caixa e acentos previstos. `filter` restringe a classificação e `tag` a área. `order` aceita `nameAsc`, `nameDesc` e `idAsc`, com desempate pelo ID. Elegibilidade e filtros precedem totais e paginação. |

A V11 registra aprovação individual de fonte e de vínculos. A publicação do pai é condição de visibilidade e cada vínculo precisa de aprovação própria. São projetáveis as referências de projetos e experiências e as evidências de curso que já atendem à publicação documental da V10. `portfolio_record` é declaração. As demais referências catalogadas contextualizam o registro. A classificação `documented` exige a projeção de curso previamente qualificada. Para tecnologia, exige-se também vínculo nativo entre a evidência e o claim do mesmo pai, além do contexto público da tecnologia. Formações e competências declaradas não possuem vínculo documental direto elegível neste recorte.

O link deve ser aprovado separadamente e coincidir com a referência elegível vigente. A projeção barra caminhos locais, URLs com credenciais ou parâmetros e código-fonte privado. Notas, chaves de origem, conteúdo de documentos e metadados internos ficam na superfície original. O papel de leitura pública recebeu somente `SELECT` na view `public_studio_source_projection` durante a ativação autorizada. Essa concessão não faz parte da migration. A configuração versionada do Java e `BFF_KNOWLEDGE_PUBLIC_SOURCES_DEV_ENABLED` ficam desligadas por padrão. Os opt-ins locais já estão ativos em DEV. A lista retorna HTTP 200 com totais zero por decisão de privacidade. [Homologação em DEV](../evidence/i07-public-sources-dev.md).

`GET /api/v1/admin/audit` retorna Page de `AuditView(id,actor,entityType,entityId,action,occurredAt,beforeState,afterState)`; sem filtro por entidade/período ou endpoint de detalhe observado. O ator deriva de SecurityIdentity. Uma conta técnica compartilhada no BFF perderia identificação individual; ela não pode ser disfarçada com um header de ator enviado pelo cliente. Estados antes/depois podem conter dados privados e precisam de acesso/minimização.

Não existe Resource global de SourceDocument, download/upload de anexos, histórico de snapshots, criação/publicação de snapshot ou API de revisão/aprovação. `source_documents` inclui acervo bruto e snapshots manuais internos de proveniência; não equivale a uma biblioteca pública de documentos.

`GET /api/v1/knowledge/documents/snapshot` tem `Cache-Control:no-store`, envelope `Snapshot(schemaVersion=1,snapshotHash,total,documents)`. Cada documento: id, type, title, content, contentHash, documentHash, metadata. Tipos: PROFILE, PROJECT, EXPERIENCE, EDUCATION, COURSE, TRACK, SKILL, TECHNOLOGY, SEMANTIC_RELATION. IDs `tipo:entityId`. Limites observados: 2000 documentos, 8 MiB de texto agregado e 10000 linhas por consulta da projeção; excesso gera falha, não truncamento silencioso.

A projeção usa leitura consistente REPEATABLE READ/READ ONLY e hashes determinísticos SHA-256, sem depender de timestamps de consulta/JSON. Código de [projeção](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/document/service/KnowledgeDocumentService.java), [Resource](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/document/resource/KnowledgeDocumentResource.java) e [DTO](https://github.com/SladeSouzaSantos/portfolio-knowledge-service/blob/27e4b9c5ac2672ff946f5e8a7b32d0adfc033ee1/src/main/java/dev/knowledge/document/dto/DocumentDtos.java).

São removidos caminhos/URLs brutos e repositórios privados da projeção, mas o texto curado inclui descrições de projetos cujo código é privado. Não há garantia de recorte de **registros públicos** conforme o Studio. Hash de snapshot não é revisão global do catálogo, data de publicação, confirmação de ingestão ou certificado de autorização.

## Erros e correlação

Problem Details com media type `application/problem+json`: type, title, status, code, detail, instance, traceId e violations[{field,message}]. Código estável e campos seguros; não repassar mensagens/valores rejeitados indiscriminadamente.

| HTTP | Códigos relevantes |
|---|---|
| 400 | VALIDATION_ERROR, MALFORMED_REQUEST, REQUEST_REJECTED |
| 401 / 403 | UNAUTHENTICATED / ACCESS_DENIED |
| 404 | RESOURCE_NOT_FOUND |
| 409 | DUPLICATE_RESOURCE, VERSION_CONFLICT, RESOURCE_IN_USE, RESOURCE_PROTECTED, CONFLICT |
| 405 / 406 / 415 | Método, Accept ou Content-Type incompatível |
| 503 / 500 | SERVICE_UNAVAILABLE / INTERNAL_ERROR |

`CorrelationIdFilter` gera um novo X-Correlation-ID no servidor para `/api/v1/`, inclusive falhas antes do REST; não confia no identificador recebido. Logo, o ID do BFF não vira automaticamente o traceId upstream. Registrar a associação entre ambos, sem alegar tracing distribuído já implementado. Autenticação interna pode emitir challenge Basic; o BFF não deve encaminhá-lo ao navegador como mecanismo de Login.

## Testes inspecionados e pendências

AdminVocabularyTest, AdminAcademicTest e AdminProfessionalTest cobrem 401/403, ciclo de vida, versão, referências, auditoria e importados. CatalogSeedTest/AcademicCatalogStatisticsTest verificam limites, detalhe, semântica e contagens. KnowledgeDocumentServiceTest/DocumentFingerprintTest verificam hashes, mudança após commit e redação de caminhos/URLs. ApiProblemTest, ProblemMappingTest e HealthEndpointTest verificam erros, correlação e saúde.

Na inspeção da baseline, o relatório histórico registrava 50 testes. As validações do recorte I-04 estão na [evidência da listagem de projetos](../evidence/i04-public-projects.md). Política pública das demais projeções, SSO, autorização de produção e revogação em consumidores continuam no [plano de testes](../environments-and-testing.md) e nos gates G-01–G-04/G-08.

