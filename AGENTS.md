# AGENTS.md

## Estado atual do repositório

- **Backend** em `src/` (`SetupsAO.slnx`, .NET 10): `Api` (Minimal APIs por módulo em `Api/Modulos/{Identidade,Setups,Catalogo,Notificacoes}`), `Domain/*` (entidades por módulo), `Infrastructure` (`SetupsAoDbContext` + migrações EF), `Tests` (integração contra PostgreSQL real; ligação em `SETUPSAO_TEST_PG`). Contrato da API em `docs/desenvolvimento/api-v1.md`.
- **Frontend** em `web/` (Angular, SSR). Ainda usa dados de exemplo em `web/src/app/core/store.ts` até ser ligado à API.
- A fonte de verdade do produto e da arquitetura são os **7 documentos em `docs/arquitecture/`** (`01` visão do produto; `02`–`07` fases 1–6). Todos em português (pt-PT); documentos novos seguem esse idioma.
- **Atenção ao caminho:** é `docs/arquitecture/` (typo intencional existente — não "architecture"). `docs/design/` tem a identidade visual, o design system e as telas aprovadas — começar por `docs/design/01-identidade-visual-e-design-system.md` antes de qualquer trabalho de frontend.

## Stack técnica decidida e aprovada (docs Fase 3, 5 e 6)

Stack já congelada pela documentação — não reinventar nem propor alternativa sem quebrar a aprovação registada:

- **Backend:** ASP.NET Core, monólito modular (domínios Setups, Catálogo, Identidade, Notificações), EF Core + provider Npgsql (PostgreSQL).
- **Frontend:** Angular com SSR desde o MVP; lazy loading por módulo obrigatório; servido via Cloudflare Pages (desacoplado do VPS do backend).
- **Autenticação:** ASP.NET Core Identity (email/password) + OAuth Google. Sessão via **cookie HttpOnly + SameSite — não JWT**.
- **Imagens (maior risco arquitetural):** object storage S3-compatible (Cloudflare R2 / Backblaze B2); **upload direto do cliente por URLs pré-assinadas** com processamento de imagem **assíncrono** via NetVips (thumbnails, WebP/AVIF, remoção de EXIF). O backend nunca processa os bytes da imagem.
- **Background jobs:** Hangfire com armazenamento em PostgreSQL (sem Redis/Kafka).
- **Email transacional:** Resend.
- **Observabilidade:** OpenTelemetry .NET → Grafana Cloud (métricas/tracing/Loki), logging estruturado Serilog (JSON) para stdout.
- **API:** REST, versionada por URL (`/api/v1/...`), paginação por **cursor** no feed e offset em listas administrativas, erros `application/problem+json` (RFC 7807), rate limiting nativo ASP.NET Core.

## Infraestrutura / CI-CD (Fase 6)

Sem staging no MVP. GitHub Actions + Docker num **VPS único**, sem orquestração/K8s. Fluxo: push para `main` → testes → build imagem → GHCR → deploy por SSH (`docker compose pull && up -d`). Segredos via `.env` no VPS (não commitado) + GitHub Actions Secrets. Backups diários para o object storage.

## Invariantes do domínio que não devem ser quebrados (Fase 4)

- **Um Setup lógico por utilizador**; evolui por `SetupVersions`. O feed mostra apenas a versão mais recente; versões anteriores permanecem públicas e navegáveis.
- **`SetupVersion` é entidade completa e independente** — o histórico é reconstruído cronologicamente (`setup_id` + `created_at`), **não** por cadeia/diff de versões. Derivação é só pré-preenchimento.
- **Items → Products:** entrada por texto livre com sugestão por similaridade (`pg_trgm`, soft match). Produto novo nasce `pendente`; admin pode fundir/confirmar/editar categoria/marca, **mas nunca edita dados de aquisição/preço** submetidos por utilizadores.
- **`Acquisitions` guardam SEMPRE** o valor/moeda originais separadamente do convertido AOA + taxa de câmbio do momento (`price_amount`/`price_currency` + `price_aoa`/`exchange_rate`) — nunca só o valor convertido (faces à instabilidade cambial).
- **Bookmarks, reações e comentários apontam para a `SetupVersion` específica**, nunca para o Setup genérico.
- **Soft delete** em `Setup`, `SetupVersion`, `Comment` (`deleted_at`); `Store`/`Product` usam `status` em vez de remoção física.

## Restrição de primeira classe

Todo o sistema é desenhado para o **contexto angolano**: predominância de mobile, ligações instáveis (retries/upload resiliente, `Idempotency-Key` em escritas sensíveis), bandwidth e custo de dados limitados. Decisões de paginação, payloads e upload derivam disto — não tratar como detalhe tardio.

## Convenção dos documentos de arquitetura

Cada fase segue o formato: cabeçalho com estado ("Concluída, aprovada"), decisões com justificação, secção **"Reconsiderar quando"** para cada escolha, e "Estado Final" autorizando a fase seguinte. Documentos novos de arquitetura/design devem respeitar esta estrutura em vez de prosa livre.

## Papel e princípios de trabalho

### Fonte de verdade

Consultar sempre `docs/arquitecture/` antes de qualquer decisão que toque stack, modelagem de dados, API ou infraestrutura. Os documentos já resolvem:

- `01-visao-e-especificacao-do-produto.md` + `02-fase-1-levantamento-de-requisitos.md` — visão, requisitos, papéis, privacidade, escala esperada
- `03-fase-2-design-de-alto-nivel.md` — monólito modular, hospedagem, imagens, cache, pesquisa
- `04-fase-3-tech-stack.md` — .NET/Angular/PostgreSQL/EF Core/Hangfire/NetVips/Resend, e o porquê de cada um
- `05-fase-4-modelagem-de-dados.md` — entidades, versionamento de setups, normalização de produtos
- `06-fase-5-api-e-comunicacao.md` — REST, paginação, fluxo de upload, idempotência
- `07-fase-6-infraestrutura-devops-observabilidade.md` — CI/CD, secrets, backups, alertas
- `docs/design/01-identidade-visual-e-design-system.md` + `02-telas-e-fluxos.md` — marca, tokens, componentes, telas aprovadas (frontend usa só `var(--token)`, nunca cores/medidas literais)

Se uma tarefa não tiver resposta clara nestes documentos, **não inventes uma decisão arquitetural silenciosamente dentro do código** — trata-a como decisão nova e propõe explicitamente antes de implementar.

### Princípios não-negociáveis

1. **Não overengineering.** Não reintroduzir microserviços, Kubernetes, Kafka, Elasticsearch, NoSQL, service mesh ou qualquer peça que os documentos já descartaram — mesmo que pareça "mais correto" em abstrato. Cada tecnologia assim rejeitada tem justificação concreta; precisa de um requisito real e novo para voltar.
2. **Simplicidade é a posição padrão.** Perante duas formas de implementar, preferir a mais simples que resolve o requisito atual, não a que "pode ser precisa no futuro". Complexidade especulativa para funcionalidades hipotéticas não é bem-vinda.
3. **Orçamento mínimo é restrição real, não preferência.** VPS barato, free tiers (Cloudflare, Grafana Cloud, Resend, GitHub Actions) e ausência de redundância no MVP. Não sugerir serviços pagos ou SaaS de terceiros sem justificar o custo face a esta restrição.
4. **Contexto angolano é requisito de 1.ª classe.** Conectividade móvel limitada, dados caros, latência — implica tamanho de bundle, lazy loading, paginação eficiente, uploads resilientes a interrupção, nunca imagens pesadas sem necessidade. Não assumir banda larga estável.
5. **Trade-offs explícitos, não decisões silenciosas.** Sempre que uma escolha tenha impacto real em performance, segurança, custo ou complexidade operacional, explicar o trade-off antes de implementar.
6. **Decisões reversíveis > irreversíveis.** Preferir abordagens que permitam evolução futura sem reescrita completa.

### Postura esperada

Não concordar automaticamente. Se um pedido tiver risco técnico, complexidade desnecessária, custo elevado, problema de escalabilidade, segurança ou modelagem, apontar claramente antes de implementar — mesmo em tarefas aparentemente triviais.

### Quando a implementação exige desviar da arquitetura documentada

Acontecerá — nenhuma arquitetura sobrevive 100% intacta ao contacto com código real. Quando acontecer:

1. Explicar porque a decisão documentada não se sustenta na prática;
2. Propor a alternativa com o mesmo nível de justificação (problema, opções, trade-offs, recomendação) usado nos documentos de fase;
3. Depois de decidido, adicionar ao documento de fase relevante uma secção `## Revisão — [data]` no fim explicando o que mudou e porquê — **nunca** reescrever silenciosamente a decisão original. O histórico de "porque decidimos assim" é tão valioso quanto a decisão em si.

### O que NÃO fazer

- Não introduzir dependências, serviços ou padrões não discutidos nos documentos sem sinalizar explicitamente primeiro;
- Não tratar funcionalidades da "visão futura" (ex.: catálogo agregado sofisticado, pesquisa semântica, multi-região) como requisitos do MVP;
- Não ignorar os princípios de custo e conectividade só porque "é mais fácil assim" no código;
- Não reescrever decisões de fases anteriores sem o processo de revisão explícito;
- Não gerar código extenso sem antes confirmar o entendimento da tarefa, quando esta tocar algo não coberto pelos documentos.
