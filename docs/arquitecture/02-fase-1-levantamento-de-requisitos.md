# Fase 1 — Levantamento de Requisitos

**Projeto:** Plataforma de Setups (Angola)
**Fase:** 1 de 6 — Levantamento de Requisitos
**Estado:** Concluída, aprovada

---

## 1. Objetivo da Fase

Transformar a ideia inicial do produto em requisitos concretos, sem entrar em decisões de tecnologia, arquitetura ou modelagem de dados. O foco foi validar o problema, mapear funcionalidades, identificar riscos e resolver ambiguidades que teriam impacto direto nas fases seguintes.

## 2. Análise Crítica Realizada

### 2.1 Pontos fortes identificados na ideia
- A tese central do produto — referências locais reais para o mercado angolano (preços, disponibilidade, importação) — é um diferencial genuíno face a alternativas internacionais genéricas (Pinterest, PCPartPicker).
- A separação conceptual entre "setup" (publicação visual) e "item/produto" (entidade normalizável) é a base correta para permitir agregação de catálogo no futuro.
- A disciplina explicitamente pedida — distinguir MVP, pós-MVP e visão futura, evitar overengineering — reduz significativamente o risco de complexidade prematura.

### 2.2 Riscos identificados
- **Cold start duplo:** o produto depende simultaneamente de conteúdo (setups publicados) e de dados estruturados (catálogo de produtos com preços); nenhum dos dois tem valor sem o outro, o que pressiona decisões de modelagem sobre autoria e curadoria inicial de dados.
- **Normalização de produtos:** sem uma estratégia clara de como o mesmo produto é identificado de forma consistente entre diferentes utilizadores, o catálogo agregado tende a tornar-se ruído em vez de dado útil. Identificado como mais um problema de processo/UX do que puramente técnico.
- **Preços multi-moeda em contexto de câmbio instável (AOA):** exige guardar o valor original, a moeda e a taxa de câmbio no momento da aquisição — nunca apenas um valor já convertido — para preservar histórico real.

### 2.3 Lacunas identificadas na definição inicial (posteriormente resolvidas nesta fase)
- Ausência de definição sobre moderação de dados estruturados do catálogo (distinta da moderação de conteúdo comunitário).
- Ausência de definição sobre se um setup poderia ter múltiplos colaboradores.
- Ausência de definição sobre o modelo de evolução de um setup ao longo do tempo (resolvida — ver secção 4).

## 3. Os Três Maiores Desafios Arquiteturais Identificados

1. **Upload e distribuição de imagens pesadas** — tensão entre qualidade de imagem (central para uma plataforma visual), custo e velocidade de upload para quem publica, e custo de dados/latência para quem consome, num contexto de ligações móveis instáveis.
2. **Conectividade, bandwidth e latência no contexto angolano** — afeta decisões de paginação, tamanho de payloads, comportamento perante quedas de ligação a meio de uma ação, e a própria escolha de onde hospedar a infraestrutura.
3. **Pesquisa, filtros, normalização e crescimento do catálogo** — risco de degradação de performance em filtros combináveis à medida que o volume de dados cresce, e risco de os dados agregados perderem utilidade sem normalização de produtos desde o início.

Estes desafios ficam registados para serem endereçados formalmente nas Fases 2, 3 e 6.

## 4. Decisões Tomadas Nesta Fase

### 4.1 Modelo de Setup e Versionamento
- Um autor possui um único setup lógico ao longo do tempo, que evolui através de versões — não múltiplos setups independentes.
- O feed de descoberta mostra sempre apenas a versão mais recente de cada setup.
- Versões anteriores permanecem públicas e navegáveis, acessíveis a partir da versão atual (não aparecem no feed).
- Uma nova versão pode ser criada por derivação (a partir da versão anterior, alterando o que mudou) ou por reestruturação total (versão nova sem herdar dados).
- Cada versão é tratada como uma entidade completa e independente — a derivação é uma conveniência de criação (pré-preenchimento), não uma dependência de dados entre versões.
- Comentários são específicos de cada versão, não acumulados ao longo do histórico do setup.

### 4.2 Lojas e Proveniência
- A entidade Loja existe desde a fase inicial, com cadastro livre pelos utilizadores.
- Um sistema de verificação/selo de loja é previsto na conceção do domínio, mas não implementado nem ativo na fase inicial.

### 4.3 Utilizadores, Acesso e Administração
- Acesso público desde o lançamento, sem convites ou lista de espera.
- Autenticação via email/password e OAuth Google.
- Dois papéis apenas: utilizador comum e administrador — sem papéis intermédios.
- Administração inclui curadoria relacionada com produtos do catálogo; o escopo exato dessa curadoria fica para definição na Fase 4 (Modelagem de Dados).

### 4.4 Notificações
- Todo evento relevante para o utilizador dispara notificação.
- Canal único na fase inicial: email. Plataforma inteiramente web, sem aplicação nativa.

### 4.5 Privacidade
- Localização (do utilizador e do setup) é sempre opcional.
- Setups são sempre públicos — não existe conceito de setup privado.

### 4.6 Escala
- Sem base de comunidade pré-existente.
- Expectativa inicial: pouco menos de algumas centenas de utilizadores no primeiro ano.

## 5. Questões Deixadas em Aberto (Deferidas para Fases Seguintes)

- Estratégia de normalização de produtos no catálogo (texto livre, autocomplete/sugestão, ou catálogo curado fechado) — deferida para a Fase 4.
- Escopo exato da curadoria de administração sobre produtos — deferida para a Fase 4.

Nenhuma destas questões foi considerada bloqueadora para o avanço à Fase 2.

## 6. Metodologia Seguida

O levantamento foi conduzido de forma interativa: apresentação de análise crítica e riscos, seguida de perguntas direcionadas apenas às decisões com impacto real na arquitetura (evitando perguntas triviais), com pausa explícita para resposta e aprovação antes de qualquer avanço de fase. Um ponto de ambiguidade relevante — o modelo real de versionamento de setups — foi identificado a meio da fase e resolvido antes do fecho, por ter impacto direto na modelagem de dados prevista para a Fase 4.

## 7. Estado Final

Fase 1 aprovada. Avanço autorizado para a **Fase 2 — Design de Alto Nível**.

## Revisão — 2026-12-14

**Mudança:** a aprovação do design "Kitanda v3" (ver `docs/design/02-telas-e-fluxos.md`) acrescenta requisitos sociais que não constavam desta fase:

1. **Seguir pessoas.** Um utilizador pode seguir outro. Como cada utilizador tem um único setup (4.1), seguir uma pessoa é seguir o seu setup. Serve para: "Novas versões" no início, prova social filtrada ("@mira, que segues, achou inspirador"), "Quem seguir" e o contador de seguidores.
2. **Resposta útil.** Numa conversa de uma versão, quem fez a pergunta (comentário de topo) pode marcar **uma** resposta como útil. A resposta útil fica no topo e conta no perfil de quem respondeu ("31 respostas úteis").
3. **Comentário sobre uma peça.** Um comentário pode referir-se a uma peça específica da versão ("sobre 03 UPS"), sem deixar de pertencer à versão (4.1).
4. **"Também quero saber".** Outros utilizadores podem juntar-se a uma pergunta sem a repetir. Recebem notificação quando houver resposta útil.
5. **Gostos em comentários.** Um gosto simples em comentários e respostas.
6. **Perguntas abertas.** Vista agregada das perguntas (comentários de topo) ainda sem resposta útil, em toda a plataforma. É uma consulta, não uma entidade nova.

**Notificações (4.4):** passam a existir os eventos "nova versão de quem segues", "a tua resposta foi marcada como útil" e "a pergunta que segues tem resposta útil". Proposta: "nova versão de quem segues" vai num **resumo diário por email**, não um email por evento, para não esgotar o plano gratuito do Resend nem fazer spam.

**Descartado:** o indicador "@mira está a escrever…" que aparece no mockup. Exigiria comunicação em tempo real (WebSockets/SignalR), que nenhuma fase previu e que não se justifica para algumas centenas de utilizadores (4.6). Fica fora do MVP.

**Porquê:** a validação do design mostrou que, sem sinais de comunidade, a plataforma parece um catálogo. Seguir e resposta útil reforçam diretamente a tese do produto (referências locais reais e troca prática de experiências, secção 7 da visão) sem mexer no modelo de setup e versões.

**Impacto:** novas entidades e campos na Fase 4 (proposta na revisão de 2026-12-14 de `05-fase-4-modelagem-de-dados.md`, aprovada em 2026-12-15). Nenhum impacto na stack (Fase 3) nem na infraestrutura (Fase 6).
