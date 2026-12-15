# Design 2 — Telas e Fluxos

**Projeto:** Plataforma de Setups (Angola) — marca **setups.ao**
**Fase:** Design 2 de 2 — Telas e Fluxos
**Estado:** Em curso. Telas centrais aprovadas (v3 mobile e desktop, 14/12/2026); restantes telas do MVP por desenhar.

---

## 1. Objetivo da Fase

Registar as telas aprovadas, a ordem e o propósito de cada bloco, e as regras de comportamento que não se veem num mockup (estados, rede lenta, dados). Também fica registado o que falta desenhar para o MVP. Os mockups interativos são a referência visual: https://claude.ai/artifact/XrrjgPQFvvdBKNWWnzyPG8 (páginas **v3** e **v3 · desktop**). Os componentes citados estão em `01-identidade-visual-e-design-system.md` e `componentes/setups-componentes.css`.

## 2. Princípios de Interface (aplicam-se a todas as telas)

- **Mobile-first:** desenhado a 390px; o desktop é uma composição dos mesmos blocos, não um produto diferente.
- **A pergunta do produto à vista:** em qualquer setup, o total em Kz e a origem das peças são visíveis sem tocar em nada.
- **Densidade com hierarquia:** muitos sinais por ecrã (preço, versão, quem reagiu, conversa), mas um só preço destacado e um só botão primário.
- **Rede lenta é o caso normal:** esqueletos com a forma real, imagens com tamanho reservado e `loading="lazy"`, rascunhos guardados localmente e uploads retomáveis. Nunca se perde o que a pessoa escreveu.
- **SSR:** feed e página de setup chegam com o conteúdo renderizado no servidor. A interação (reagir, seguir) hidrata depois, com atualização otimista.

## 3. Telas Aprovadas — Mobile (v3)

### 3.1 Início (feed)
**Objetivo:** descobrir setups e ver o que mudou em quem se segue.
**Blocos, por ordem:**
1. Cabeçalho: logotipo, notificações (com contador) e o próprio avatar.
2. Pesquisa ("Peça, marca, loja ou @pessoa") e botão de filtros com o número de filtros ativos.
3. Filtros ativos como chips removíveis e contagem de resultados com ordenação ("Mais recentes").
4. **Novas versões** de quem se segue: anéis com a etiqueta da versão; "N por ver".
5. **Perguntas abertas:** carrossel de perguntas sem resposta útil (tema · nº de respostas).
6. Cartões de setup (componente SetupCard), com paginação por cursor (Fase 5).
7. Navegação inferior: Início · Perguntas · Publicar · Coleções · Eu.

**Estados:** sem filtros ("A mostrar todos os setups"); não segue ninguém (vazio com "Explorar setups"); a carregar (esqueleto de cartão); fim da lista.

### 3.2 Setup (visão geral)
**Objetivo:** responder "quanto custa e onde se compra" e conversar sobre esta versão.
**Blocos, por ordem:**
1. Barra: voltar · endereço `setups.ao/<utilizador>` (mono) · partilhar · mais opções.
2. Galeria com **peças marcadas** sobre a foto (número + nome curto) e miniaturas.
3. Meta (nicho · cidade · atualizado), título, autor com **Seguir**, e três números: seguidores · guardaram esta versão · respostas úteis.
4. Prova social filtrada por quem se segue ("@mira e @edson.k, que segues, acharam inspirador").
5. Separadores de secção.
6. **Custos:** total da versão (preço destacado), diferença face à versão anterior, barra por categoria e barras por origem.
7. **Recibo:** filtro por categoria; cada linha expande para loja, data, estado, preço original, câmbio guardado e custos de importação.
8. **Histórico de versões:** v4 → v1, com as diferenças em etiquetas (por exemplo, "+ 2.º monitor") e a opção de comparar.
9. **Conversa nesta versão:** comentários ligados opcionalmente a uma peça ("sobre 03 UPS"), respostas, resposta útil no topo e campo "Pergunta algo ao …".
10. Ações fixas: Gosto · Inspirador · Guardar numa coleção.

**Regras:** as diferenças entre versões são calculadas comparando duas versões completas, nunca guardadas como diff (invariante da Fase 4). Os preços mostram sempre o original e o câmbio guardado.

### 3.3 Nova versão · adicionar peça
**Objetivo:** registar uma peça com proveniência e preço em menos de um minuto.
**Blocos, por ordem:**
1. Título "Nova versão v5" com "rascunho guardado · há 3 s" e Pré-visualizar.
2. Passos: 1 Fotos · 2 Peças · 3 Detalhes · 4 Rever.
3. Resumo de derivação: "Derivado da v4 · 10 peças", total antigo → novo e diferenças (−1 · +1).
4. Categoria (chips) · nome da peça com **sugestões do catálogo** (pg_trgm, Fase 4), mostrando a faixa de preços observada · opção "Criar «…»", que fica por confirmar pela equipa · marcar na foto.
5. **De onde veio?** Loja em Luanda, outra província, importei, serviço de importação, marketplace, segunda mão, feito por medida, presente.
6. Loja/serviço com sugestão ("Citada em 7 setups"); escrever um nome novo regista a loja.
7. Moeda · preço · câmbio (preenchido com o do dia e editável).
8. Custos de importação (frete, taxas) e total da peça em Kz.
9. Rodapé: "+ Outra" · **Adicionar ao recibo**.

**Regras:** guarda sempre `price_amount`/`price_currency` e `price_aoa`/`exchange_rate` (invariante da Fase 4). O rascunho é guardado localmente a cada alteração. O upload de fotos segue o fluxo de URL pré-assinada da Fase 5 e retoma depois de quedas de rede.

## 4. Telas Aprovadas — Desktop (v3 · desktop)

- **Feed:** três colunas. À esquerda, menu (Início, Perguntas, Coleções, O meu setup) e filtros sempre visíveis (nicho, orçamento em Kz, origem das peças). Ao centro, a grelha de cartões. À direita, a coluna social: novas versões, perguntas abertas e "Quem seguir".
- **Setup:** caminho (início / nicho / utilizador). O recibo é uma **tabela** (# · peça · origem · loja · quando · original · importação · total) e o histórico chama-se "Como este setup cresceu". A conversa fica numa coluna, e o resumo (autor, números, custos, ações) noutra.
- **Adicionar peça:** formulário à esquerda. À direita, o **recibo da nova versão ao vivo** (total e diferença face à versão anterior) e "O que a comunidade sabe" (em quantos setups a peça aparece, faixa de preços registada, quem a tem). O progresso do upload aparece em linha ("1 foto a enviar (60%). Se a rede cair, continua de onde parou.").

## 5. Alinhamentos entre a v3 e o Design System

Onde o mockup e o design system diferem, prevalece o design system:

| Na v3 | No design system | Porquê |
|---|---|---|
| Etiqueta "resposta útil" em lima | Contorno e selo em `success` | O lima fica reservado ao preço e ao que é novo |
| Contagem de "Inspirador" em lima sobre botão preto | Contagem em `on-inverse` | Mesmo motivo |
| Campos com contorno #E6E6E1 | Campos com `line-strong` | Contraste 3:1 para controlos |
| Fontes via Google Fonts | Fontes servidas localmente | Sem pedidos a terceiros, com cache |

## 6. Funcionalidades Vistas na v3 que Não Estavam nos Requisitos

A v3 aprovada mostra funcionalidades sociais que não constavam da Fase 1. Ficaram registadas como revisão em `docs/arquitecture/02-fase-1-levantamento-de-requisitos.md`, com uma proposta de modelagem em `05-fase-4-modelagem-de-dados.md`, **a aprovar antes de implementar**: seguir, resposta útil, comentário sobre uma peça, "também quero saber", gostos em comentários e perguntas abertas. O indicador "a escrever…" fica **fora** (exigiria tempo real; ver a revisão).

## 7. Telas do MVP por Desenhar

| Tela | Notas |
|---|---|
| Entrar / criar conta | Email + password e Google (Fase 3). Sessão por cookie. |
| Publicar — passos 1 (Fotos), 3 (Detalhes), 4 (Rever) | Upload retomável; aviso de privacidade (EXIF removido, cuidado com a morada visível). |
| Comparar versões | Duas versões lado a lado, diferenças de peças e custo. |
| Perguntas | Lista de perguntas abertas e respondidas, filtrável por tema. |
| Coleções | Lista e detalhe de coleção (moodboard). Guardar aponta para a versão. |
| Perfil / definições | Nome, bio, localização opcional, tema, preferências de email. |
| Notificações | Lista no site (a entidade `Notification` tem `read_at`); envio por email. |
| Pesquisa e filtros (mobile) | Folha inferior com os filtros combináveis da visão do produto. |
| Denunciar | Folha simples, polimórfica (setup, comentário, utilizador). |
| Administração do catálogo | Produtos pendentes, fundir duplicados, editar categoria/marca. Só desktop. |
| Erros e vazios globais | 404, sem ligação, manutenção. |

## 8. Reconsiderar Quando

- **Densidade do cartão do feed:** se as métricas mostrarem scroll lento ou dados a mais por cartão em 3G, remover primeiro o comentário em destaque e depois a barra de custos.
- **Coluna social no desktop:** se ninguém lhe tocar, fundir no feed.
- **Peças marcadas na foto:** se o custo de marcar desmotivar a publicação, tornar opcional depois da publicação.

## 9. Estado Final

Telas centrais aprovadas. Fase em curso até as telas da secção 7 estarem desenhadas. As decisões sociais da secção 6 aguardam aprovação da modelagem antes de entrarem no código.
