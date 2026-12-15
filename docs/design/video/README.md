# Kit de vídeo setups.ao

Animações e peças de vídeo da marca, geradas por código a partir do logotipo em contornos e dos tokens (`../tokens/tokens.json`). Plano completo: "Plano do kit de vídeo e animações SetupAO".

## Entrega 1 · Logotipo (15/12/2026)

| Peça | O que faz | Duração | Ficheiros |
|---|---|---|---|
| L1 Assinatura principal | `setups` entra letra a letra, a etiqueta lima cresce a partir do ponto, `.ao` encaixa | 3,0 s | mp4 16:9, 9:16, 1:1 · alfa · lottie |
| L2 Assinatura curta | A etiqueta `.ao` desliza, `setups` aparece num corte seco | 1,2 s | mp4 16:9, 9:16, 1:1 · alfa |
| L3 Símbolo "s." | Mosaico aparece, o `s` desenha-se em traço, o ponto lima cai no sítio | 2,0 s | mp4 1:1 · alfa · lottie |
| L4 Símbolo para logotipo | `s.` abre-se em `setups.ao`, o ponto vira a etiqueta | 2,8 s | mp4 16:9, 9:16 · alfa · lottie |
| L5 Loop de espera | O ponto lima pulsa (loop perfeito) | 2,0 s | mp4 1:1 · alfa · lottie |
| L6 Marca de água | Símbolo mono a 40%, entra e sai em 300 ms | 3,0 s | alfa branco e preto, 240×240 |
| A1 Arranque da app | L4 acelerado | 0,9 s | lottie |

Nomes: `<peça>-<proporção>-<tema>`. `claro` = texto escuro (para fundos claros), `escuro` = texto claro (para fundos escuros).

## Entrega 2 · Peças reutilizáveis (15/12/2026)

Todas usam Geist e Geist Mono, os ícones de `../icons/` e o mesmo gesto da etiqueta lima. Texto de exemplo em pt-AO, preços em Kz.

| Peça | O que é | Duração | Ficheiros |
|---|---|---|---|
| V1 Intro | Logotipo (L1) sobe e entra o título do episódio | 4,0 s | mp4 16:9, 9:16 · claro/escuro |
| V2 Outro | Logotipo + "Vê este setup em" + endereço + QR code | 5,0 s | mp4 16:9, 9:16, 1:1 · claro/escuro |
| V9 Título de capítulo | "01" + título, ecrã cheio ou faixa por cima do vídeo | 3,0 s | mp4 (ecrã cheio) · alfa (faixa) |
| V3 Lower third | Avatar, nome, @utilizador e cidade | 5,0 s | alfa 16:9, 9:16 · claro/escuro |
| V4 Cartão de peça | Categoria, nome, proveniência com ícone, preço na etiqueta lima | 5,0 s | alfa 16:9, 9:16 · claro/escuro |
| V5 Recibo do setup | Peças a imprimir linha a linha, total na etiqueta, câmbio | 8,0 s | alfa 16:9, 9:16 · claro/escuro |
| V6 Contador de preço | Número a contar até ao valor, que acaba dentro da etiqueta | 4,0 s | alfa 16:9, 9:16, 1:1 · claro/escuro |
| V7 Etiqueta de versão | "v2 · novo" + data, no canto superior | 4,0 s | alfa 16:9, 9:16 · claro/escuro |
| V8 Marcador na foto | Ponto lima pulsa, linha abre para o nome e o preço | 4,0 s | alfa 16:9, 9:16 |
| V10 Transições | Varrimento (0,67 s), ponto "s." (0,8 s), deslize (0,53 s) | — | alfa 16:9, 9:16 |
| V11 Legendas | Estilo de legenda com a palavra activa sublinhada a lima | do SRT | alfa 16:9, 9:16 · claro/escuro |
| V12 Chamada guardar/seguir | Botão é tocado e muda de estado, "+1" | 4,0 s | alfa 16:9, 9:16, 1:1 · claro/escuro |

- As peças com alfa ocupam o ecrã inteiro (1920×1080 ou 1080×1920) já na posição certa: é só pôr numa faixa acima do vídeo, em 0,0.
- Zonas seguras: 5% de margem no 16:9; no 9:16 ficam fora da coluna direita (160 px) e dos 20% de baixo, onde o TikTok e o Instagram põem botões.
- Transições: o ecrã fica totalmente coberto no frame do meio. Põe o corte entre os dois clips nesse frame.
- `claro` = cartões brancos (para vídeo claro), `escuro` = cartões escuros (o normal).
- `demo/` (só na pré-visualização) mostra as peças sobre um fundo de exemplo.

### Mudar o texto (nome, peça, preço…)

Cada peça lê um JSON. Há exemplos em `templates/props/`.

```bash
cd templates
npm run estudio                     # abre o Remotion Studio: escolhe a peça e edita o texto no painel de props
node render.mjs V3-lower-third-16x9-escuro-alfa --props=props/pessoa.json
node render.mjs V4-cartao-peca-9x16-escuro-alfa --props=props/peca.json
```

O ficheiro sai em `out/pecas/`. O tema vai no próprio JSON (`"tema": "claro"`).

### Legendas (V11)

- Gerar por cima do vídeo: põe o teu `.srt` no campo `srt` do JSON e corre `node render.mjs V11-legendas-16x9-escuro-alfa --props=props/legendas.json`. A palavra activa é estimada dividindo o tempo de cada legenda pelo número de palavras.
- Ou usar as legendas do próprio Resolve com o mesmo estilo: selecciona a faixa de legendas → *Inspector → Track Style*: fonte **Geist SemiBold**, tamanho 46 (1080p), cor `#F2F2EE`, fundo `#121212` com opacidade 80%, posição a ~110 px do fundo. Números em **Geist Mono**. Exemplo: `pecas/exemplo-legendas.srt`.

### Fontes para o DaVinci Resolve

Para editar texto dentro do Resolve com a letra da marca, instala os ficheiros de `fontes/` (Geist e Geist Mono, licença OFL, livre para uso comercial): botão direito → *Instalar para todos os utilizadores*, e reinicia o Resolve.

## Entrega 3 · Redes sociais e app (15/12/2026)

| Peça | O que é | Tamanho | Ficheiros (`social/`) |
|---|---|---|---|
| S1 Capa de vídeo | Foto, título, preço total na etiqueta, símbolo no canto | 1280×720 e 1080×1920 | `png/S1-capa-*.png` |
| S2 Story "setup da semana" | Foto, autor, 3 peças com proveniência e preço, total | 1080×1920, 6 s | `mp4/S2-story-*.mp4` e `png/S2-story-*.png` |
| S3 Carrossel "quanto custa" | Capa, 1 slide por peça, total, chamada final | 1080×1350 (4:5) | `carrossel-claro/` e `carrossel-escuro/` |
| S4 Avatar e capas de perfil | Símbolo "s." parado e animado; capas X, YouTube, LinkedIn, Facebook | 1:1, 1500×500, 2560×1440, 1584×396, 1640×624 | `png/S4-*.png`, `gif/`, `mp4/S4-avatar-animado-1x1.mp4` |
| A2 Estados da app | Guardado, versão publicada, lista vazia, a carregar | 96×96 a 200×160 | `logotipo/lottie/A2-*.json` (1,6 a 3,5 KB) |

- **Foto real:** as capas, o story e o carrossel usam uma imagem de exemplo. Põe a foto em `templates/public/fotos/` e acrescenta `"foto": "nome.jpg"` ao JSON (exemplos em `templates/props/capa.json`, `story.json`, `carrossel.json`).
- Capa do YouTube: o conteúdo fica dentro da zona segura de 1546×423 px que aparece em todos os ecrãs.
- Carrossel: o número de slides acompanha o número de peças do JSON (capa + peças + total + chamada).
- A2 na app: `A2-guardado` toca uma vez ao guardar, `A2-publicado` ao publicar uma versão, `A2-vazio` em listas sem itens (o ponto continua a pulsar: usar `loop` a partir do frame 30), `A2-carregamento` é o L5.

## Pastas

- `logotipo/mp4/` — H.264, 30 fps, com fundo `#FAFAF8` (claro) ou `#0E0E0D` (escuro).
- `logotipo/alfa/` — MOV ProRes 4444 com transparência, 30 fps. Tela justa: 1600×480 para o logotipo, 1080×1080 ou 512×512 para o símbolo.
- `logotipo/lottie/` — JSON para lottie-web (app Angular, site). 3 a 15 KB cada, sem imagens embutidas.
- `pecas/mp4/` e `pecas/alfa/` — entrega 2, mesmos formatos.
- `fontes/` — Geist e Geist Mono em TTF, para instalar no Windows.
- `social/` — entrega 3: `png/`, `mp4/`, `gif/`, `carrossel-claro/`, `carrossel-escuro/`.
- `templates/` — o projeto que gera tudo (Remotion 4 + React).

## Usar no DaVinci Resolve

1. Arrasta o `.mov` de `alfa/` para o Media Pool e coloca-o numa faixa acima do vídeo.
2. O Resolve lê o alfa do ProRes 4444. Se aparecer fundo preto: botão direito no clip → *Clip Attributes* → *Alpha Mode: Straight*.
3. Versão `escuro` sobre imagens escuras, `claro` sobre imagens claras.
4. Tamanho em *Inspector → Transform → Zoom*. Área livre à volta = altura da etiqueta `.ao`.
5. Marca de água: faixa no topo, canto, ~120 px de largura num vídeo 1080p.

## Usar na app (Lottie)

```ts
import lottie from 'lottie-web/build/player/lottie_light';
lottie.loadAnimation({ container: el, renderer: 'svg', loop: false, autoplay: true, path: '/assets/lottie/A1-arranque-escuro.json' });
```

Com `prefers-reduced-motion`, mostrar só o último frame (`anim.goToAndStop(anim.totalFrames - 1, true)`).

## Voltar a gerar

Requer Node 20+ e Google Chrome. Remotion é gratuito para indivíduos e empresas até 3 funcionários (ver licença em github.com/remotion-dev/remotion).

```bash
cd templates
npm install
npm run estudio          # pré-visualizar e afinar no browser
npm run render           # todos os MP4 e MOV com alfa do logotipo → out/logotipo/
node render.mjs V        # todas as peças de vídeo → out/pecas/
node render.mjs S        # redes sociais → out/social/ (PNG, MP4, GIF)
node render.mjs S1-capa-16x9-png --props=props/capa.json
node render.mjs L1        # só as composições que começam por L1
npm run lottie           # Lottie → out/logotipo/lottie/
```

- Cores e curvas: `src/brand.ts` (copiadas dos tokens). Curva da marca: `cubic-bezier(0.2, 0, 0, 1)`.
- Caminhos do logotipo: `brand.json` / `src/paths.ts`, extraídos dos SVG de `../logo/`.
- Cada animação é uma função `frame → estado` em `src/logo/animations.tsx`; o gerador Lottie (`lottie/gerar-lottie.mjs`) repete os mesmos tempos.
- Peças de vídeo: `src/video/pecas.tsx` (componentes), `src/video/registo.tsx` (formatos e textos de exemplo), `src/video/ui.tsx` (cores, zonas seguras, etiqueta lima).
