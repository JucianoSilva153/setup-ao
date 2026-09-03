# Fase 3 — Definição da Tech Stack

**Projeto:** Plataforma de Setups (Angola)
**Fase:** 3 de 6 — Definição da Tech Stack
**Estado:** Concluída, aprovada

---

## 1. Objetivo da Fase

Escolher e justificar tecnologias concretas para cada peça definida na arquitetura macro da Fase 2, partindo da preferência inicial expressa pelo utilizador (backend .NET, frontend Angular), validando-a tecnicamente em vez de a aceitar sem análise, e resolvendo as escolhas ainda em aberto (email transacional, processamento de imagens, estratégia de sessão).

## 2. Backend: .NET vs. Node.js/NestJS

**Decisão:** ASP.NET Core.

**Análise:** ambas as opções são tecnicamente adequadas ao domínio e ao orçamento — nenhuma tem vantagem estrutural clara sobre a outra a esta escala. O fator decisivo foi a fluência já existente do utilizador em .NET, que maximiza produtividade imediata sem curva de aprendizagem, combinado com a maturidade do ecossistema .NET para os requisitos do projeto (ORM, autenticação, background jobs, processamento de imagens). Não foi identificado nenhum motivo técnico para desviar da preferência inicial.

## 3. Frontend: Angular — Análise Crítica e Mitigações

**Decisão:** Angular, com Server-Side Rendering (SSR) desde o MVP.

**Risco identificado:** aplicações Angular sem otimização tendem a ter bundle JavaScript inicial maior do que alternativas mais leves, o que pesa em ligações móveis lentas — um requisito de primeira classe definido desde a Fase 1. Este risco não invalida a escolha de Angular, mas exige mitigação deliberada.

**Mitigações decididas:**
- Lazy loading por módulo/rota — não-negociável desde o dia 1;
- Build de produção otimizado (tree-shaking, minificação);
- CDN com cache agressivo para os assets JS/CSS;
- **Server-Side Rendering (Angular SSR/hidratação)** — decidido pelo utilizador para ser incluído já no MVP, apesar do custo de complexidade adicional de build/deploy, pela melhoria significativa no tempo até conteúdo útil visível em ligação lenta.

## 4. Base de Dados e ORM

**Decisão:** PostgreSQL (confirmado na Fase 2) com Entity Framework Core, provider Npgsql.

**Justificação:** produtividade superior a um micro-ORM (ex.: Dapper) para uma equipa pequena, através de migrations automáticas e queries tipadas via LINQ. Dapper fica registado como opção pontual para queries de performance crítica no futuro, não como escolha geral do projeto.

## 5. Autenticação

**Decisão:** ASP.NET Core Identity (email/password) + `Microsoft.AspNetCore.Authentication.Google` (OAuth).

**Estratégia de sessão:** cookies HttpOnly + SameSite, não JWT. Justificação: a plataforma é inteiramente web, sem cliente mobile nativo nem consumidores externos da API previstos — cookies são mais simples de implementar e mais seguros neste cenário (evitam exposição de token a XSS), sem o overhead de gestão de tokens que só se justifica com múltiplos tipos de cliente.

## 6. Object Storage e Processamento de Imagens

**Object storage:** AWS S3 SDK para .NET (`AWSSDK.S3`), compatível com Cloudflare R2 e Backblaze B2 (ambos compatíveis com a API S3), evitando SDKs proprietários.

**Processamento de imagens:** NetVips (bindings .NET para libvips), em vez de SixLabors.ImageSharp. Justificação: ImageSharp tem licenciamento comercial pago acima de um limite de receita anual, o que introduz uma ambiguidade a monitorizar no futuro; NetVips é totalmente open-source (LGPL), além de mais eficiente em memória e performance.

## 7. Background Jobs

**Decisão:** Hangfire, com armazenamento em PostgreSQL (`Hangfire.PostgreSql`), evitando a necessidade de Redis apenas para esta função. Inclui dashboard de monitorização e retries automáticos.

## 8. Email Transacional

**Decisão:** Resend.

**Análise:** o utilizador não tinha conta em nenhum provider (Brevo, Amazon SES, Resend foram considerados). Resend foi escolhido por combinar free tier suficiente para a escala esperada, integração simples via API HTTP sem SDK pesado, e por não exigir a criação de uma conta AWS apenas para este propósito — mantendo o número de serviços externos geridos o mais baixo possível. Amazon SES foi descartado apesar de ser o mais barato a longo prazo, devido à fricção inicial de configuração (verificação de domínio, sandbox de envio) desproporcional ao custo real desta fase, que é zero em qualquer das três opções.

**Reconsiderar quando:** o volume de emails crescer ao ponto de o custo por email em Resend se tornar relevante face a alternativas mais baratas em escala.

## 9. Observabilidade

**Decisão:** OpenTelemetry .NET SDK, exportando via OTLP para o tier gratuito do Grafana Cloud (confirmado na Fase 2, sem alterações nesta fase).

## 10. Hospedagem do Frontend

**Decisão:** build estático do Angular (com SSR) servido via Cloudflare Pages (free tier), desacoplado do VPS que serve o backend. Isto mantém o VPS dedicado apenas à API, e beneficia do edge da Cloudflare para todos os utilizadores em Angola.

## 11. Estado Final

Fase 3 aprovada sem questões em aberto. Avanço autorizado para a **Fase 4 — Modelagem de Dados**.
