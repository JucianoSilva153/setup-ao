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

## Revis�o � 2026-09-04

**Mudan�a:** a entidade `User` passou a derivar de `IdentityUser<Guid>` e o `SetupsAoDbContext` passou a herdar de `IdentityDbContext<User, IdentityRole<Guid>, Guid>`. Em consequ�ncia, a tabela `users` (tal como modelada na sec��o 4.1) foi substitu�da pelas tabelas `AspNet*` geridas pelo ASP.NET Core Identity (`AspNetUsers`, `AspNetRoles`, `AspNetUserRoles`, `AspNetUserClaims`, `AspNetUserLogins`, `AspNetUserTokens`; a schema v3 do Identity adiciona ainda suporte a passkeys/WebAuthN).

**Porqu�:** a Fase 3 decidiu usar ASP.NET Core Identity para autentica��o email/password + OAuth Google. A integra��o idiom�tica do Identity exige que a entidade do utilizador seja o `IdentityUser`; manter a tabela `users` de dom�nio puro obrigaria a duas no��es de utilizador (uma de dom�nio, outra do Identity) a sincronizar � mais complexo e fr�gil. A decis�o aprovada foi tornar a entidade de dom�nio E o registo de autentica��o na mesma coisa.

**Impacto:** as rela��es 1:N que apontavam para `users` (`setups.user_id`, `comments.user_id`, `reactions.user_id`, `bookmarks.user_id`, `collections.user_id`) passam a referenciar `AspNetUsers.id` com `ON DELETE CASCADE` (comportamento padr�o do Identity). O �ndice �nico `users.email` foi absorvido pelo �ndice �nico `AspNetUsers.NormalizedEmail` do Identity. A migra��o inicial foi regenerada de raiz (a anterior nunca foi aplicada a nenhuma base de dados � estava bloqueada pela indisponibilidade de Docker).
