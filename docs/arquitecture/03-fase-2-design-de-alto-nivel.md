# Fase 2 — Design de Alto Nível

**Projeto:** Plataforma de Setups (Angola)
**Fase:** 2 de 6 — Design de Alto Nível
**Estado:** Concluída, aprovada

---

## 1. Objetivo da Fase

Definir a arquitetura macro da plataforma — as peças estruturais (frontend, backend, base de dados, storage, CDN, cache, pesquisa, mensageria, autenticação, observabilidade) e a forma como se relacionam — sem ainda escolher tecnologias específicas de implementação. Cada decisão foi tomada com base em dois critérios explícitos definidos pelo utilizador antes do início da fase: orçamento mínimo e escala inicial pequena (sub-centena a poucas centenas de utilizadores, sem base de comunidade pré-existente).

## 2. Restrição Orientadora

A hospedagem ficou por decidir na Fase 1, com duas condições explícitas: análise a ser feita nesta fase, e restrição de orçamento forte (preferência pela opção mais barata possível). Esta restrição foi usada como critério dominante para desempatar entre alternativas ao longo de toda a fase, sobrepondo-se a preferências de "melhor prática" que fariam sentido a maior escala.

## 3. Monólito Modular vs. Microserviços

**Decisão:** monólito modular, com separação interna clara por domínio (Setups, Catálogo, Identidade, Notificações), comunicando internamente através de interfaces, não de acoplamento direto entre módulos.

**Justificação:** a esta escala, microserviços introduzem custo de infraestrutura, complexidade operacional e overhead de desenvolvimento não compensados pelos benefícios (escalabilidade independente, isolamento de falhas), que só se tornam relevantes com volumes de tráfego e equipas maiores. A modularização interna preserva a possibilidade de extrair um módulo específico como serviço separado no futuro, caso um domínio concreto (ex.: processamento de imagens) comece a exigir isolamento — sem pagar agora o custo de uma arquitetura distribuída.

**Reconsiderar quando:** um módulo específico começar a consumir recursos desproporcionais e a afetar a disponibilidade do resto do sistema.

## 4. Hospedagem

**Decisão:** VPS internacional de baixo custo (ex.: Hetzner, DigitalOcean, Contabo) para backend e base de dados. Cloud "grande" (AWS/Azure/GCP) descartada para o MVP por desalinhamento de modelo de custo com esta escala. Datacenter local em Angola considerado, mas não escolhido para o MVP por menor maturidade de serviços de storage/CDN nativos face ao ganho de latência.

**Mitigação de latência:** uso de CDN com pontos de presença próximos de África (Cloudflare) para conteúdo estático, separando o que precisa de estar perto do utilizador (leitura de imagens/assets) do que pode tolerar alguma latência adicional (escritas pontuais).

**Disponibilidade:** aceite explicitamente que o MVP corre sem redundância de infraestrutura — uma falha do VPS único implica indisponibilidade até intervenção manual. Trade-off aceite conscientemente em troca de custo mínimo.

**Backups:** backups diários automatizados da base de dados, considerados suficientes para esta fase.

**Reconsiderar quando:** crescimento de utilizadores ou de exigência de disponibilidade justificar redundância ou migração para infraestrutura mais próxima de Angola.

## 5. Imagens — Upload, Storage e Distribuição

Identificado desde a Fase 1 como o maior risco arquitetural. Decisões tomadas:

- **Object storage S3-compatible** (Cloudflare R2 ou Backblaze B2) em vez de armazenamento no próprio servidor, pela ausência ou baixo custo de egress.
- **Upload direto do cliente para o storage**, via URLs assinadas geradas pelo backend — o backend nunca processa os bytes do ficheiro, evitando sobrecarregar o VPS único e reduzindo o impacto de ligações instáveis durante o upload.
- **Processamento assíncrono pós-upload** (geração de thumbnails e formatos modernos) como background job dentro do próprio monólito.
- **CDN à frente do storage**, com cache agressivo para as imagens processadas.

## 6. Base de Dados

**Decisão:** instância única de PostgreSQL, sem réplicas de leitura, sharding ou bases de dados especializadas adicionais nesta fase.

## 7. Cache

**Decisão:** sem cache dedicado (ex.: Redis) no MVP. Cache HTTP/CDN cobre o ganho de performance mais relevante (conteúdo estático) sem custo ou complexidade adicional.

**Reconsiderar quando:** queries específicas do feed ou pesquisa começarem a pesar visivelmente na base de dados com o crescimento de utilizadores.

## 8. Pesquisa e Filtros

**Decisão:** PostgreSQL nativo (índices compostos e full-text search nativo), sem Elasticsearch/OpenSearch no MVP.

**Reconsiderar quando:** volume de setups na casa dos milhares, ou necessidade de pesquisa semântica/fuzzy sofisticada sobre o catálogo de produtos.

## 9. Mensageria

**Decisão:** nenhuma mensageria dedicada (sem Kafka/RabbitMQ). Jobs assíncronos (processamento de imagem, envio de email) correm como background jobs dentro do próprio monólito.

**Reconsiderar quando:** volume de jobs assíncronos exigir retry robusto, priorização de filas ou processamento distribuído por múltiplas instâncias.

## 10. Autenticação

**Decisão (nível arquitetural):** autenticação própria — email/password e OAuth Google — gerida pelo próprio backend, sem serviço terceiro pago, alinhado com a restrição de orçamento.

## 11. Observabilidade

**Decisão:** instrumentação com OpenTelemetry desde o início, mas com backend de métricas/tracing gerido em tier gratuito (ex.: Grafana Cloud) em vez de infraestrutura Prometheus/Grafana autogerida — evita o custo operacional de mais uma peça de infraestrutura a operar num único VPS pequeno, mantendo portabilidade futura por não depender de instrumentação proprietária.

**Reconsiderar quando:** os limites do tier gratuito forem ultrapassados, ou for necessária maior retenção histórica de dados.

## 12. Diagrama Conceptual

Foi produzido um diagrama de arquitetura macro mostrando o fluxo: Cliente (browser) comunica com a CDN para conteúdo estático e com o Backend (monólito) para chamadas de API; o Backend comunica com PostgreSQL e gera URLs assinadas para permitir upload direto do cliente para o Object Storage, que fica servido através da CDN.

## 13. Direção de Stack (registada para a Fase 3)

Preferência primária expressa pelo utilizador: backend em .NET, frontend em Angular. Fica registado como ponto de partida para a Fase 3 (Definição da Tech Stack), onde será validado tecnicamente e comparado com alternativas antes de confirmação final.

## 14. Estado Final

Fase 2 aprovada sem questões em aberto. Avanço autorizado para a **Fase 3 — Definição da Tech Stack**.
