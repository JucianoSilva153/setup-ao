# Design 1 — Identidade Visual e Design System

**Projeto:** Plataforma de Setups (Angola) — marca **setups.ao**
**Fase:** Design 1 de 2 — Identidade Visual e Design System
**Estado:** Concluída, aprovada (14/12/2026)

---

## 1. Objetivo da Fase

Definir a identidade visual da plataforma (nome de marca, logotipo, cor, tipografia) e o design system que a interface Angular vai consumir (tokens, componentes, estados), antes de qualquer implementação de frontend. O resultado tem de respeitar as restrições já aprovadas nas fases de arquitetura: mobile-first, dados caros, ligação instável, orçamento mínimo e Angular SSR.

Os artefactos finais estão nesta pasta (ver secção 9). A versão navegável, com pré-visualização dos componentes nos dois temas, está em https://claude.ai/artifact/Lwe9h7cg8LxfGYfrNXGDU7.

## 2. Processo e Alternativas Consideradas

Foram apresentadas três direções, cada uma com feed, página de setup e fluxo de adicionar peça (canvas: https://claude.ai/artifact/XrrjgPQFvvdBKNWWnzyPG8):

| Direção | Ideia | Resultado |
|---|---|---|
| **Bancada** | Escuro, ficha técnica, muito mono | Descartada: fria, pesada em ecrãs pequenos ao sol. |
| **Montra** | Editorial claro, mosaico de fotos | Descartada: bonita, mas esconde os preços e a proveniência, que são o diferencial do produto. |
| **Kitanda** | Comunidade, "recibo" de peças | Escolhida, com revisões. |

A Kitanda passou por três iterações:

- **v1** usava cores da bandeira, padrões geométricos e carimbos. Rejeitada por ser cliché e estereotipada.
- **v2** reduziu tudo a neutros com um acento lima e Geist/Geist Mono. Aprovada na direção, mas considerada demasiado simplista.
- **v3**, a versão aprovada, ficou mais densa e com sinais de rede social: seguir, anel de novas versões, quem reagiu, resposta útil. Tem versão mobile e desktop.

## 3. Decisões Tomadas

### 3.1 Nome e marca
**Decisão:** a marca é **setups.ao**, sempre escrita assim (minúsculas, junta). O domínio faz parte do nome.
**Justificação:** diz o que é (setups), de onde é (.ao) e dispensa símbolos nacionais para afirmar a origem.
**Reconsiderar quando:** o domínio `.ao` não puder ser registado, ou se a plataforma passar a servir outros países.

### 3.2 Direção visual: neutra, sem estereótipos
**Decisão:** preto (#121212) sobre branco-gelo (#FAFAF8), linhas finas, cantos suaves, sem sombras em cartões. Não se usam bandeira, mapas, padrões "étnicos" nem cores da bandeira. Angola está presente no conteúdo (Kz, lojas, bairros), não em ornamentos.
**Justificação:** as fotos dos setups são as protagonistas e a interface fica fora do caminho. Também foi um pedido explícito do dono do produto.
**Reconsiderar quando:** testes com utilizadores mostrarem que a marca não é reconhecida como local.

### 3.3 Um único acento: verde-lima
**Decisão:** `accent` #D4F25A é a única cor de marca. Usa-se em quatro sítios apenas: o `.ao` do logotipo, preços destacados, o que é novo (versão nova, peça nova numa versão) e o ponto do símbolo. Nunca é texto sobre fundo claro (1,2:1). Quando o acento tem de ser texto, usa-se `accent-text` (#4A6400 no claro).
**Justificação:** com um só acento, o olho vai direto ao preço e ao que mudou, que são as duas perguntas do produto.
**Reconsiderar quando:** surgir uma segunda categoria de informação tão importante como o preço.

### 3.4 Tipografia: Geist + Geist Mono, servidas localmente
**Decisão:** Geist para texto e Geist Mono só para números, versões e etiquetas, ambas variáveis em woff2 (OFL) e servidas pelo próprio site.
**Justificação:** a mono dá o "toque tech moderado" pedido e alinha os preços em colunas (algarismos tabulares). Servir as fontes localmente evita pedidos a terceiros (Google Fonts) e permite cache longo. Com os dois ficheiros variáveis, são cerca de 115 KB numa única descarga.
**Reconsiderar quando:** o peso das fontes aparecer no orçamento de performance (Lighthouse). Nesse caso, gerar subsets latin-ext.

### 3.5 Logotipo e símbolo
**Decisão:** o logotipo é "setups" em Geist Bold mais ".ao" em Geist Mono dentro de uma etiqueta lima (a mesma forma do preço destacado). O símbolo é "s." (o ponto lima isolado), usado como ícone da app e favicon. Regras de uso em `logotipo.md`.
**Justificação:** o logotipo reutiliza um elemento que já existe na interface (a etiqueta), por isso a marca e o produto são a mesma coisa. Os SVG têm o texto em contornos e não dependem de fontes.
**Reconsiderar quando:** houver necessidade de marca registada (pode exigir um símbolo mais distintivo do que uma letra).

### 3.6 Tema claro e escuro desde o início
**Decisão:** os dois temas existem nos tokens. Por omissão segue `prefers-color-scheme`, com escolha manual por `data-theme`.
**Justificação:** o custo é baixo quando se trabalha só com tokens (nenhuma cor literal nos componentes), e muitos utilizadores têm o telemóvel em modo escuro.
**Reconsiderar quando:** o tema escuro duplicar o trabalho de QA sem uso real (medir a percentagem de sessões em escuro).

### 3.7 Tokens como CSS custom properties, sem biblioteca de UI
**Decisão:** a fonte é `tokens/tokens.json`, exportada para `tokens/setups-tokens.css` (variáveis CSS). Os componentes são CSS puro (`componentes/setups-componentes.css`, prefixo `.sa-`), a portar para componentes Angular standalone. Não se adota nenhuma biblioteca de componentes (Angular Material, PrimeNG ou outras).
**Justificação:** está alinhado com o princípio "não overengineering" e com o tamanho de bundle (contexto angolano). Uma biblioteca de UI traria peso e uma estética a combater. As variáveis CSS funcionam com SSR sem JavaScript.
**Reconsiderar quando:** forem precisos componentes complexos com acessibilidade difícil de acertar à mão (datepicker, combobox avançado). Nesse caso, avaliar Angular CDK (sem estilos), e não uma biblioteca completa.

### 3.8 Acessibilidade como requisito
**Decisão:** contraste AA verificado em todos os pares de texto dos dois temas. Alvos de toque de pelo menos 44px. Anel de foco visível. A cor nunca é o único sinal. Respeita-se `prefers-reduced-motion`.
**Justificação:** os telemóveis são usados ao sol e com ecrãs fracos, e cumprir estes mínimos não custa nada se for feito desde o início.
**Ajuste face à v3:** os campos de formulário passam a ter contorno `line-strong` (3:1). A linha fina da v3 (#E6E6E1, 1,2:1) fica só nos cartões.
**Reconsiderar quando:** nunca para baixo do AA.

## 4. Tokens (resumo)

| Família | Conteúdo |
|---|---|
| Cor | 34 tokens semânticos × 2 temas (superfícies, linhas, texto, acento, estados, dados, avatares) |
| Tipografia | 9 estilos sans + 5 mono (display 40 → micro 10; price-lg 24 → tag 10) |
| Espaçamento | base 4px: 2, 4, 6, 8, 12, 16, 20, 24, 32, 48, 64 |
| Raio | 4, 6, 10, 14, 20, full |
| Outros | sombra de overlay (só para elementos flutuantes), tamanhos (toque 44, compacto 32, avatares), espessuras de linha, durações |

O valor e a regra de uso de cada token estão em `tokens/tokens.json` (campo `usage`).

## 5. Componentes

Botão (com Seguir), botão-ícone, campo, chip, tag (peça e proveniência), preço, versão + anel de novas versões, avatar + prova social, barra de custos, cartão de setup, barra de reações, resposta (útil), recibo, navegação inferior, cabeçalho, avisos/toast, carregamento/vazio. Cada componente tem estados documentados (hover, pressionado, foco, desativado, a carregar, erro, selecionado).

## 6. Impacto nas Fases de Arquitetura

- **Fase 3 (Tech Stack):** nenhuma dependência nova. Fontes e ícones são ficheiros estáticos; ícones em falta vêm de Lucide (`lucide-angular`, com tree-shaking).
- **Fase 4 (Modelagem):** a v3 introduz funcionalidades sociais que ainda não estavam modeladas. Ficaram registadas como revisão em `02-fase-1-levantamento-de-requisitos.md` e como proposta de modelagem em `05-fase-4-modelagem-de-dados.md`.

## 7. Questões em Aberto

- Ícones PWA: a manifest e o service worker não estão decididos (a Fase 3 não fala de PWA). Os ícones já existem para não bloquear essa decisão.
- Fotografia de marca (redes sociais, página de entrada): fica para quando houver setups reais publicados.

## 8. Metodologia Seguida

As direções foram apresentadas lado a lado, com telas interativas. O feedback foi recolhido por iteração (v1 → v2 → v3) e a identidade só foi formalizada depois de a v3 ser aprovada. Os contrastes foram calculados e os logotipos e componentes foram validados por renderização nos dois temas.

## 9. Artefactos

| Caminho | Conteúdo |
|---|---|
| `README.md` | Guia de marca: essência, voz, cor, tipografia, espaço, iconografia, imagem, movimento, acessibilidade |
| `logotipo.md` | Construção, variações, área de proteção, tamanhos mínimos, usos proibidos |
| `02-telas-e-fluxos.md` | Telas aprovadas (v3 mobile e desktop) e telas do MVP por desenhar |
| `tokens/` | `tokens.json` (fonte), `setups-tokens.css` (export), `fonts/` |
| `componentes/setups-componentes.css` | Referência de componentes em CSS puro |
| `logo/` | Logotipo e símbolo (SVG/PNG), favicons, ícones PWA/iOS, imagem de partilha |
| `icons/` | Ícones base (24px, traço 2px) |

## 10. Estado Final

Identidade visual e design system aprovados. A seguir: **Design 2 — Telas e Fluxos** (`02-telas-e-fluxos.md`), e depois implementação do frontend Angular a partir dos tokens.
