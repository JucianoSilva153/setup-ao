# Fase 4 — Modelagem de Dados

**Projeto:** Plataforma de Setups (Angola)
**Fase:** 4 de 6 — Modelagem de Dados
**Estado:** Concluída, aprovada

---

## 1. Objetivo da Fase

Desenhar o modelo de domínio e de base de dados, resolvendo as duas questões deixadas deliberadamente em aberto desde a Fase 1 (estratégia de normalização de produtos e escopo da curadoria de admin), e definindo as entidades, relações, integridade e estratégias de indexação necessárias para suportar as decisões das fases anteriores.

## 2. Estratégia de Normalização de Produtos

**Decisão:** texto livre com sugestão por similaridade (soft match), usando a extensão nativa `pg_trgm` do PostgreSQL — sem introduzir Elasticsearch ou qualquer motor de pesquisa externo, mantendo a decisão da Fase 2.

**Funcionamento:** ao adicionar um item a uma versão de setup, o utilizador escreve o nome; o sistema sugere produtos já existentes com nome semelhante. Se o utilizador escolhe uma sugestão, o item liga-se a um `Product` existente. Caso contrário, é criado um `Product` novo com estado `pendente`.

**Justificação:** as outras duas alternativas consideradas (texto livre puro, ou catálogo fechado curado) foram descartadas — a primeira condena o catálogo agregado a ficar inutilizável sem limpeza manual retroativa; a segunda transforma o admin num gargalo obrigatório para qualquer publicação, incompatível com a fase inicial do produto.

## 3. Escopo da Curadoria de Admin sobre Produtos

**Decisão:** o admin pode fundir produtos duplicados (reatribuindo todos os itens associados ao duplicado), editar categoria/marca de um produto, e marcar um produto `pendente` como `confirmado`. O admin nunca edita ou apaga dados de aquisição/preço submetidos por utilizadores.

## 4. Modelo de Entidades — Núcleo

Foi produzido um diagrama entidade-relacionamento cobrindo o núcleo do domínio: `Users`, `Setups`, `SetupVersions`, `Items`, `Products`, `Acquisitions`, `Stores` e `Comments`, com os respetivos campos principais e relações de cardinalidade.

### 4.1 Setup e Versionamento
- `Setups`: um por utilizador (relação 1:1 com `Users`), conforme decidido na Fase 1.
- `SetupVersions`: cada versão é uma entidade completa e independente (não um diff da anterior) — a derivação de uma versão a partir da anterior é uma conveniência de criação (pré-preenchimento de formulário), não uma dependência de dados persistida entre versões. O histórico é reconstruído por ordem cronológica (`setup_id` + `created_at`), sem necessidade de referência explícita à versão anterior.

### 4.2 Itens, Produtos, Lojas e Aquisição
- `Items`: pertence a uma `SetupVersion`; pode ligar-se a um `Product` do catálogo, ou ficar apenas com `custom_name` em texto livre até ser eventualmente associado.
- `Products`: inclui `status` (`pendente`/`confirmado`), `category_id` e `brand_id`.
- `Stores`: cadastro livre desde o MVP, com campo `verified` presente no modelo mas não ativo (confirmado na Fase 2).
- `Acquisitions`: relação 1:1 com `Item`. Guarda sempre o valor e a moeda originais (`price_amount`, `price_currency`) separadamente do valor convertido e da taxa usada no momento (`price_aoa`, `exchange_rate`), nunca apenas um valor já convertido — preservando histórico real face à instabilidade cambial, conforme decidido na Fase 1.

### 4.3 Engajamento — Bookmark, Reaction, Comment, Collection
**Decisão final (revista durante a fase):** `Bookmark`, `Reaction`, `Comment` e os itens de `Collection` apontam todos para a `SetupVersion` específica, não para o `Setup` genérico. A proposta inicial de fazer o `Bookmark` "seguir" automaticamente a versão mais recente do autor foi descartada — o utilizador confirmou que quer poder marcar ou reagir a uma versão anterior especificamente, o que exige que o bookmark fique associado a essa versão exata, tal como comentários e reações.

- `Reaction`: tipos fixos por agora (like + "Inspirador"), sem necessidade de enum extensível na modelagem nesta fase; constraint única por `setup_version_id + user_id + type`.
- `Comment`: suporta respostas via `parent_comment_id` (thread de um nível).

### 4.4 Entidades de Apoio (não representadas no diagrama)
- `ProductCategory` e `Brand` — apoio a `Product`, com possibilidade de hierarquia em `ProductCategory` no futuro (não implementada no MVP).
- `Tag` e tabela de junção `SetupVersionTag` (N:N).
- `Report` — polimórfico (`target_type` + `target_id`), cobre denúncias de setup, comentário ou utilizador.
- `Notification` — `user_id`, `type`, referência ao evento de origem, `read_at`.

## 5. Preocupações Estruturais

**Multi-moeda:** tratado ao nível de `Acquisitions`, conforme secção 4.2.

**Soft delete:** aplicado a `Setup`, `SetupVersion` e `Comment` (campo `deleted_at`). Não aplicado a `Store` ou `Product`, que usam `status` para desativação/fusão em vez de remoção física, por poderem estar referenciados por dados de outros utilizadores.

**Concorrência:** não é uma preocupação relevante para escrita de conteúdo (autoria única por setup, sem edição concorrente do mesmo recurso). Relevante apenas durante a fusão de produtos duplicados pelo admin, resolvida com transação simples ao nível da base de dados.

**Índices prioritários:**
- `SetupVersion(category, total_budget)` — composto, para os filtros combináveis do feed;
- `SetupVersion(setup_id, created_at)` — para reconstrução do histórico de versões;
- `Item(product_id)`;
- `Product(name)` com índice GIN via `pg_trgm` — para a pesquisa por similaridade da estratégia de normalização de produtos.

**Auditoria:** timestamps `created_at`/`updated_at` em todas as tabelas. Log de auditoria dedicado reservado apenas a ações de admin sobre o catálogo (fusões, aprovações) — não necessário para ações de utilizador comum nesta fase.

## 6. Estado Final

Fase 4 aprovada, com uma revisão de modelagem feita durante a própria fase (bookmarks/reações por versão específica, não por setup genérico) antes do fecho. Avanço autorizado para a **Fase 5 — Design da API e Comunicação**.

## Revisão — 2026-09-04

**Mudança:** a entidade `User` passou a derivar de `IdentityUser<Guid>` e o `SetupsAoDbContext` passou a herdar de `IdentityDbContext<User, IdentityRole<Guid>, Guid>`. Em consequência, a tabela `users` (tal como modelada na secção 4.1) foi substituída pelas tabelas `AspNet*` geridas pelo ASP.NET Core Identity (`AspNetUsers`, `AspNetRoles`, `AspNetUserRoles`, `AspNetUserClaims`, `AspNetUserLogins`, `AspNetUserTokens`; a schema v3 do Identity adiciona ainda suporte a passkeys/WebAuthN).

**Porquê:** a Fase 3 decidiu usar ASP.NET Core Identity para autenticação email/password + OAuth Google. A integração idiomática do Identity exige que a entidade do utilizador seja o `IdentityUser`; manter a tabela `users` de domínio puro obrigaria a duas noções de utilizador (uma de domínio, outra do Identity) a sincronizar — mais complexo e frágil. A decisão aprovada foi tornar a entidade de domínio E o registo de autenticação na mesma coisa.

**Impacto:** as relações 1:N que apontavam para `users` (`setups.user_id`, `comments.user_id`, `reactions.user_id`, `bookmarks.user_id`, `collections.user_id`) passam a referenciar `AspNetUsers.id` com `ON DELETE CASCADE` (comportamento padrão do Identity). O índice único `users.email` foi absorvido pelo índice único `AspNetUsers.NormalizedEmail` do Identity. A migração inicial foi regenerada de raiz (a anterior nunca foi aplicada a nenhuma base de dados — estava bloqueada pela indisponibilidade de Docker).

## Revisão — 2026-12-14 (aprovada em 2026-12-15)

**Contexto:** os requisitos sociais acrescentados em `02-fase-1-levantamento-de-requisitos.md` (revisão de 2026-12-14) precisam de modelagem. Esta secção foi uma **proposta**; foi aprovada ponto a ponto pelo utilizador em 2026-12-15, sem alterações, e pode entrar no código. Mantém-se o princípio de não criar entidades especulativas.

**Proposta:**

| Requisito | Modelagem | Notas |
|---|---|---|
| Seguir | Nova tabela `follows` (`follower_id`, `followed_id`, `created_at`, `last_seen_at`). PK composta; `CHECK (follower_id <> followed_id)`; índice em `followed_id`. | Segue-se o **utilizador** (1:1 com `Setup`). `last_seen_at` alimenta o "N por ver" das novas versões, sem tabela de leituras por versão. |
| Resposta útil | Campo `helpful_reply_id` (nullable, FK para `comments`) no **comentário de topo**. | Uma só resposta útil por pergunta, garantida pelo próprio modelo. A regra "a resposta tem de ser filha desta pergunta" e "só o autor da pergunta marca" fica no domínio. As contagens do perfil fazem-se por consulta. |
| Comentário sobre peça | Campo `item_id` (nullable, FK para `items`) em `comments`. | Validação no domínio: o item pertence à mesma `SetupVersion` do comentário. Respeita a invariante "comentários por versão". |
| "Também quero saber" | Nova tabela `comment_followers` (`comment_id`, `user_id`, `created_at`), PK composta. | Também serve de lista de destinatários da notificação de resposta útil. |
| Gostos em comentários | Nova tabela `comment_likes` (`comment_id`, `user_id`, `created_at`), PK composta. | Separada de `Reaction`, que aponta para `SetupVersion` (4.3) e não deve passar a ser polimórfica. |
| Perguntas abertas | Sem entidade. Consulta sobre `comments` com `parent_comment_id IS NULL AND helpful_reply_id IS NULL AND deleted_at IS NULL`. | Índice parcial com essa condição, ordenado por `created_at`. O tema vem da categoria do `item_id`, quando existe. |

**Alternativas descartadas:**
- *Seguir o `Setup` em vez do utilizador:* equivalente hoje (1:1), mas o utilizador é a entidade estável e o `Setup` tem soft delete.
- *Tabela `setup_version_views` para "por ver":* mais exata, mas cresce com cada visualização. `last_seen_at` por relação de seguir chega para o MVP.
- *Reutilizar `Reaction` para gostos em comentários:* exigiria `target_type` polimórfico e partiria a constraint única de 4.3.

**Soft delete:** se a resposta marcada como útil for apagada (`deleted_at`), `helpful_reply_id` mantém-se e a interface mostra "resposta removida"; o autor da pergunta pode marcar outra.

**Reconsiderar quando:** o "por ver" precisar de ser exato por versão (por exemplo, notificações push), ou o volume de gostos em comentários justificar contadores desnormalizados.

## Revisão — 2026-12-15 (implementação do backend)

**Mudança:** ao construir a API que substitui os dados de exemplo do front-end, o modelo ganhou campos e entidades de apoio que a secção 4 não detalhava. Nenhum muda as invariantes desta fase.

| Onde | O quê | Porquê |
|---|---|---|
| `AspNetUsers` | `Handle` (único, minúsculas), `Bio`, `Location`, `Avatar`, preferências de email (`EmailConversa`, `EmailReacoes`, `EmailResumo`). | As rotas do site são `/@handle/v3`; as preferências decidem o que sai por email (Fase 1: notificações só por email). |
| `setup_versions` | `Number` (único por setup) e `Change` (nota curta do que mudou). `TotalBudget` passa a ser calculado ao publicar (preço AOA + frete + taxas). | `Number` é só para rotas e leitura humana: o histórico continua a reconstruir-se por `created_at`, sem ligação entre versões. |
| `images` + `photos` | `images` regista cada upload (chave no bucket, estado `Pendente/Confirmada/Pronta/Falhou`, dimensões). `photos` liga uma versão às suas imagens, por ordem. | Fluxo de upload da Fase 5. Uma versão derivada cria linhas novas em `photos` que apontam para as mesmas imagens (imutáveis), sem depender da versão anterior. |
| `items` | `Position`, `Category` e marcação opcional numa foto (`PinPhotoId`, `PinX`, `PinY`). | "03 UPS", tema das perguntas sobre uma peça e peças marcadas na foto. |
| `acquisitions` | `AcquiredOn` (mês), `FreightAoa`, `TaxesAoa`; `AcquisitionMethod` guarda a origem ("Importei", "Segunda mão"…). Sai `ImportCost`. | O formulário separa frete e taxas. O valor e a moeda originais continuam separados do valor AOA e do câmbio. |
| `products` | Estado `Fundido` e `MergedIntoId`. | A fusão (secção 3) não apaga o duplicado; peças novas que o escolham seguem para o destino. |
| `stores`, `brands` | `NormalizedName` único. | Evita "Loja Kero" e "loja kero" como lojas diferentes. |
| `product_categories` | As 8 categorias do MVP semeadas com ids fixos. | Lista fechada no front-end. |
| `collection_setup_versions` | Passa a entidade explícita com `CreatedAt`. | Ordenar a coleção por data em que se guardou. |
| `notifications` | `Text`, `Link`, `Fragment` fixos no momento do evento e `EmailedAt`. | O email agrupado e o resumo diário marcam o que já trataram. |
| `reports`, `admin_audit` | Denúncias com estado e quem resolveu; registo das ações de admin. | Secções 4.4 e 5. |
| `idempotency_records` | Resposta guardada por (`user`, `Idempotency-Key`) durante 24h. | Fase 5, secção 7. |

**Decisões de implementação:**
- O rascunho de "publicar" continua no browser; a API recebe a versão completa de uma vez. Evita uma tabela de rascunhos e respeita "cada versão é completa".
- Comentários não têm filtro global de soft delete: um comentário apagado com respostas aparece como "comentário removido".
- Coleções são privadas no MVP (só a dona as vê).
- Imagens: só variantes WebP (480 e 1280 px). AVIF fica de fora por agora porque a codificação é lenta para o CPU de um VPS barato; o original (com EXIF) é apagado depois de processado.

**Reconsiderar quando:** houver muitos rascunhos perdidos entre dispositivos (rascunho no servidor), ou o tráfego de imagens justificar AVIF.
