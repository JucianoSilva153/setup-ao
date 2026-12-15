# setups.ao — identidade e design system

> **Documentos desta pasta:** [`01-identidade-visual-e-design-system.md`](01-identidade-visual-e-design-system.md) (decisões, formato de fase) · [`02-telas-e-fluxos.md`](02-telas-e-fluxos.md) (telas aprovadas e por desenhar) · [`logotipo.md`](logotipo.md) (regras do logotipo) · este README é o **guia de marca**.

**setups.ao** é a comunidade de setups de Angola: secretárias, quartos de estudo, estações de jogo e de trabalho, mostrados peça a peça, com o preço real e o sítio onde se comprou. Este documento é a fonte da verdade da marca e da interface. Nasce da direcção aprovada "Kitanda v3" (mobile + desktop) e torna-a sistemática.

## Essência

- **Promessa:** "Quanto custa montar isto em Angola, e onde se compra?" Tudo o que desenhamos serve esta pergunta.
- **Carácter:** simples, mas não simplista. Preciso como uma ficha técnica, caloroso como uma conversa entre vizinhos. Um toque tech moderado, nunca frio.
- **O que não somos:** nada de bandeira, padrões geométricos "étnicos", carimbos, mapas de África ou cores da bandeira como decoração. Angola está nas pessoas, nos preços em Kz, nas lojas e nos bairros que aparecem no conteúdo, não em ornamentos.

## Os três sinais da marca

1. **Preto sobre branco-gelo.** `ink` (#121212) sobre `bg` (#FAFAF8). A interface é quase monocromática para as fotos dos setups serem as protagonistas.
2. **Um só acento: verde-lima** (`accent`, #D4F25A). Aparece em quatro sítios e só nesses: o `.ao` do logotipo, preços destacados, o que é **novo** (versão nova, peça nova numa versão) e o ponto do símbolo. Se uma tela tem lima em mais de três sítios, há lima a mais.
3. **Mono para números.** Geist Mono só em preços, contagens, versões (`v4`), câmbio e etiquetas de metadados. Frases nunca são mono.

## Voz e escrita

- Português de Angola/Portugal, tratamento por **tu**, frases curtas. "Publica o teu setup", "Segue 3 setups de que gostes".
- Concretos: "842.500 Kz", "Loja · Kinaxixi", "Importado", "2.ª mão". Nunca "preço acessível" ou "loja de confiança".
- Botões com verbo primeiro, sem ponto final. Mensagens de erro dizem o que fazer: "Falhou o envio da foto 4. Toca para tentar de novo."
- Sem pontos de exclamação, sem emoji na interface, sem superlativos.
- Números: milhares com ponto, decimais com vírgula (`842.500 Kz`, `câmbio 912,40`). Moeda depois do número, com espaço. Datas `03/12/2026`; tempo relativo "há 2 h", "há 5 dias".

## Cor

Todos os valores estão em `tokens.json` (tema **Claro** primeiro, **Escuro** a seguir). Regras:

- Fundo de página é sempre `bg`; cartões e campos são `surface` com contorno `line` de 1px. Sem sombras em cartões; `shadow-overlay` só no que flutua (menus, folhas, toasts).
- Texto: `ink` principal, `ink-muted` secundário (≥5.7:1 em `bg`, `surface` e `surface-chip` nos dois temas), `ink-subtle` só para placeholder e desactivado e só sobre `surface`.
- **Lima nunca é texto sobre claro** (1.2:1). Quando o acento tem de ser texto, usa `accent-text` (oliva #4A6400 no claro, 6.7:1; lima no escuro). Sobre lima, o texto é sempre `on-accent` (#121212, 14.8:1).
- Estados (`success`, `warning`, `danger`, `info` + `*-soft`) são só para feedback. O verde de `success` só marca "Resposta útil" e confirmações; não é uma segunda cor de marca.
- Gráficos (`data-1…4`) distinguem-se por luminosidade, não por matiz.
- Campos de formulário usam `line-strong` (3:1); cartões usam `line` (fina, decorativa). É uma escolha deliberada de acessibilidade.
- Tema escuro: segue `prefers-color-scheme` por omissão, com escolha manual em `data-theme`.

## Tipografia

- **Geist** (sans) para tudo o que se lê; **Geist Mono** para números e etiquetas. Ambas OFL, ficheiros variáveis em `fonts/` (servir localmente: zero pedidos a terceiros, importante em dados caros).
- Escala em `tokens.json › type`: `display` 40, `title-1` 28, `title-2` 20, `title-3` 16, `body-lg` 16, `body` 14, `label` 13, `small` 12, `micro` 10; mono `price-lg` 24, `price` 15, `mono-sm` 12, `meta` 11, `tag` 10.
- Títulos com tracking negativo (-0.3 a -1.2px), sempre em minúsculas de frase. Nada em maiúsculas corridas.
- Algarismos tabulares (`font-variant-numeric: tabular-nums`) em toda a mono.

## Espaço, forma e grelha

- Base de 4px: `space-1` (4) a `space-16` (64). Margem lateral no telemóvel `space-4`; entre secções `space-6` (telemóvel) / `space-8` (desktop).
- Cantos suaves, nunca redondos de mais: `radius-xs` 4 (versão), `radius-sm` 6 (tags, preço), `radius-md` 10 (botões, campos), `radius-lg` 14 (cartões), `radius-xl` 20 (folhas). Círculos só em avatares, chips de filtro e o anel de versões.
- Alvos de toque ≥ 44px (`size-touch`).
- Desktop: conteúdo até 1200px; feed em 3 colunas (menu lateral · feed · coluna social).

## Iconografia

Traço de 2px, cantos e pontas arredondados, grelha de 24px, sem preenchimento (excepto estado activo de Gosto). Os ícones base estão em `assets/Icones` (`currentColor`). Para o que faltar, usar **Lucide** (`lucide-angular`), que tem o mesmo desenho. Tamanhos: 20px na navegação, 18px em botões-ícone, 16px em linha, 12px em chips e tags.

## Imagem

- Fotos reais dos setups, luz natural, sem banco de imagens. A foto mostra o setup inteiro; os pormenores vão nas peças marcadas.
- Sem filtros, molduras ou texto por cima da foto (excepto a etiqueta branca "N peças marcadas").
- Carregamento: tamanho reservado, `loading="lazy"`, fundo `surface-chip` enquanto carrega, formatos AVIF/WebP com várias larguras. EXIF removido no servidor.

## Movimento

Pouco e rápido: `duration-fast` (120ms) para estados, `duration-base` (200ms) para folhas e menus, easing `ease-out`. Nada se move sozinho. Com `prefers-reduced-motion`, as durações vão a zero e o esqueleto deixa de pulsar.

## Acessibilidade (mínimos)

- Contraste AA verificado em todos os pares de texto dos dois temas (valores no `usage` de cada token).
- Foco visível sempre: anel `focus` de 2px, afastado 2px (preto no claro, lima no escuro).
- Ícones sozinhos têm `aria-label`; alternâncias (Seguir, Gosto) usam `aria-pressed`; a navegação usa `aria-current`.
- Cor nunca é o único sinal: versão nova tem anel **e** etiqueta; resposta útil tem contorno **e** selo com texto.

## Como usar no código (Angular SSR)

- `tokens/setups-tokens.css` (nesta pasta) define todas as variáveis CSS (`--bg`, `--ink`, `--accent`, `--space-4`, `--radius-lg`…), os dois temas e classes de texto `.t-*`. Importar uma vez em `styles.css` global.
- `components/bundle.css` tem os componentes em CSS puro com prefixo `.sa-`; serve de referência para os componentes Angular (cada componente encapsula a sua classe e lê só variáveis).
- Nunca escrever cores ou medidas literais nos componentes: sempre `var(--token)`.
- Logotipo no cabeçalho em HTML (`.sa-logo`), no resto em SVG (`assets/Logotipo`). Favicons e ícones de app em `assets/App e favicon`.

## Componentes

Botão, botão-ícone, campo, chip, tag (peça e proveniência), preço, versão + anel de novas versões, avatar + prova social, barra de custos, cartão de setup, barra de reacções, resposta (útil), recibo de peças, navegação inferior, cabeçalho, avisos/toast e carregamento/vazio. Cada um tem guia e pré-visualização com os estados.

## Nesta pasta

- `tokens/` — `setups-tokens.css` (variáveis CSS, temas, `@font-face`), `tokens.json` (fonte), `fonts/` (Geist e Geist Mono variáveis, OFL).
- `logo/` — logotipo e símbolo em SVG (contornos), PNG, `favicon.ico`/`favicon.svg`, ícones PWA/iOS e `og-image.png`.
- `icons/` — ícones base (24px, traço 2px, `currentColor`).
- `componentes/setups-componentes.css` — referência dos componentes em CSS puro (prefixo `.sa-`).
- Design system vivo, com pré-visualizações dos componentes nos dois temas: https://claude.ai/artifact/Lwe9h7cg8LxfGYfrNXGDU7

### Angular (exemplo)

```html
<!-- index.html -->
<link rel="icon" href="favicon.ico" sizes="48x48">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="theme-color" content="#FAFAF8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0E0E0D" media="(prefers-color-scheme: dark)">
```

```css
/* styles.css */
@import './design/setups-tokens.css';
```
