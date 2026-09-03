# Fase 6 — Infraestrutura, DevOps e Observabilidade

**Projeto:** Plataforma de Setups (Angola)
**Fase:** 6 de 6 — Infraestrutura, DevOps e Observabilidade
**Estado:** Concluída, aprovada

---

## 1. Objetivo da Fase

Definir ambientes, pipeline de CI/CD, gestão de segredos, logging, alertas, health checks, plano de recuperação de desastre e monitorização de custos — fechando o ciclo de seis fases da arquitetura.

## 2. Ambientes

**Decisão:** sem ambiente de staging dedicado no MVP. Um staging separado implicaria um segundo VPS, dobrando o custo de infraestrutura para um benefício que só se justifica com equipa maior ou maior frequência de deploys arriscados.

**Mitigação:** desenvolvimento local com Docker Compose replicando os serviços de produção; pipeline de CI a correr testes automatizados antes de qualquer deploy, funcionando como rede de segurança parcial.

**Reconsiderar quando:** crescimento de equipa ou aumento do custo de um deploy problemático em produção justificar o investimento num segundo ambiente.

## 3. CI/CD e Deploy

**Decisão:** GitHub Actions (free tier) + containerização com Docker — um único container/`docker-compose` no VPS, sem orquestração (sem Kubernetes), coerente com os princípios de não overengineering definidos desde a Fase 1.

**Fluxo:** push para `main` → build e testes automatizados → build da imagem Docker → push para GitHub Container Registry → deploy via SSH para o VPS (`docker compose pull && up -d`) → verificação de saúde da aplicação.

## 4. Secrets Management

**Decisão:** variáveis de ambiente — ficheiro `.env` no VPS (não commitado) para produção, GitHub Actions Secrets para o pipeline de CI/CD. Sem gestor de secrets dedicado (ex.: Vault), por não existir ainda o problema de coordenação entre múltiplas equipas/serviços que essa ferramenta resolve.

**Reconsiderar quando:** existirem múltiplos ambientes e pessoas com necessidade de acesso diferenciado a segredos diferentes.

## 5. Logging, Métricas e Tracing

Métricas e tracing já decididos nas Fases 2/3 (OpenTelemetry .NET SDK → Grafana Cloud, free tier). Fechado nesta fase: logging estruturado (Serilog, formato JSON) escrito para stdout do container, capturado e enviado para o mesmo Grafana Cloud (Loki) — consolidando toda a observabilidade sob um único fornecedor e login, em vez de espalhar por múltiplas ferramentas.

## 6. Health Checks e Alertas

- **Health check:** endpoint nativo ASP.NET Core (`/health`), verificando conectividade à base de dados e ao object storage.
- **Monitorização externa:** serviço de uptime ping gratuito (ex.: UptimeRobot free tier), a verificar o `/health` a partir de fora da própria infraestrutura — necessário porque um monitor interno não avisa se o VPS inteiro cair.
- **Alertas:** via Grafana Cloud (alerting incluído no free tier já em uso), cobrindo servidor em baixo, taxa de erro anómala e disco quase cheio, notificando por email diretamente — sem depender do Resend, reservado a emails transacionais para utilizadores.

## 7. Disaster Recovery

Dado que a Fase 2 aceitou conscientemente correr sem redundância de infraestrutura, o plano de recuperação precisa de ser concreto:

- **Backups diários** (decidido na Fase 2) copiados para fora do próprio VPS — enviados automaticamente para o object storage já usado para imagens (R2/B2), para sobreviver a uma perda total do servidor.
- **Runbook de recuperação:** provisionar novo VPS → restaurar backup mais recente → redeploy via o mesmo pipeline de CI/CD → apontar DNS para o novo servidor.
- **Expectativas realistas:** RPO até 24h (dado o backup diário); RTO na ordem de horas, coerente com a tolerância a indisponibilidade já aceite na Fase 2.

## 8. Monitorização de Custos

A stack depende de múltiplos free tiers (Cloudflare R2/Pages, Grafana Cloud, Resend, GitHub Actions) e um único custo pago recorrente (o VPS). Decisão: alertas de billing configurados apenas no provider do VPS (única fatura real); uso dos free tiers acompanhado nos respetivos dashboards, sem necessidade de ferramenta de FinOps dedicada.

## 9. Estado Final

Fase 6 aprovada sem questões em aberto. Com esta fase, fecham-se as seis fases da arquitetura da plataforma de setups, desde o levantamento de requisitos até infraestrutura e observabilidade.
