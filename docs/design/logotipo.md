# Logotipo

## Construção

O logotipo é o próprio endereço: **setups** em Geist Bold com tracking -3,5%, seguido de **.ao** em Geist Mono SemiBold dentro de uma etiqueta lima de cantos suaves. A etiqueta é o sinal da marca: é a mesma forma do preço destacado e da versão nova na interface. O logotipo diz o que o produto faz (setups), de onde é (.ao) e como fala (números, etiquetas).

- O texto está convertido em contornos (SVG sem dependência de fontes).
- O ponto de `.ao` está aproximado do `a` (kerning óptico) para a etiqueta ler-se como uma palavra.
- Altura da etiqueta = 0,88 × corpo de `setups`; centrada na altura-x; canto = 18% da altura da etiqueta.

## Símbolo — "s."

O símbolo é o **s** de setups seguido de um ponto quadrado lima: o mesmo ponto de `.ao`, isolado. Lê-se "s ponto", remete para o domínio e para o "novo" (o ponto lima é o mesmo sinal das versões novas). Usa-se como ícone de app, favicon, avatar da marca nas redes e marca d'água discreta.

## Variações

| Ficheiro | Quando |
|---|---|
| `setups-ao-logotipo-cor.svg` | Principal. Sobre `bg`, branco ou fotos claras. |
| `setups-ao-logotipo-escuro.svg` | Sobre fundos escuros (`bg` do tema escuro, fotos escuras). |
| `setups-ao-logotipo-mono-preto.svg` | Uma só cor: impressão a preto, gravação, carimbo de documentos. `.ao` recortado. |
| `setups-ao-logotipo-mono-branco.svg` | Uma só cor sobre fundos de cor ou fotos, quando o lima não tem contraste. |
| `setups-ao-simbolo.svg` | Ícone de app (iOS/Android/PWA), avatar nas redes. |
| `setups-ao-simbolo-lima.svg` | Alternativa em lima para autocolantes, capas e fundos escuros. |
| `setups-ao-simbolo-mono.svg` | Símbolo a uma cor, sem fundo. |
| `favicon.svg` / `favicon.ico` | Separador do browser (16, 32, 48 px). |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` | Manifesto PWA e iOS. O maskable tem o símbolo dentro da zona segura de 80%. |
| `og-image.png` | Pré-visualização de ligações (1200×630). |

## Área de protecção e tamanho mínimo

- **Área livre** à volta do logotipo = altura da etiqueta `.ao`. Nada entra nesse espaço: texto, outras marcas, arestas do ecrã.
- **Mínimo:** logotipo com 72px de largura no ecrã (16px de corpo em `setups`) / 20mm impresso. Abaixo disso usa o símbolo.
- Símbolo: mínimo 16px (favicon). Em 16px o ponto lima mantém-se, por isso não simplificar.

## Cor

- No claro: `setups` em `ink`, etiqueta `accent`, `.ao` em `on-accent`.
- No escuro: `setups` em `ink` do tema escuro (#F2F2EE), etiqueta continua lima, `.ao` continua #121212.
- A etiqueta é **sempre** lima ou, na versão mono, da mesma cor que `setups` com `.ao` recortado. Nunca outra cor.

## Não fazer

- Não escrever "Setups.ao", "SETUPS.AO" ou "setups .ao": é sempre **setups.ao**, junto, minúsculas.
- Não separar `.ao` da etiqueta nem usar a etiqueta sem `.ao` como logotipo.
- Não esticar, inclinar, contornar, pôr sombra ou gradiente.
- Não trocar as fontes nem redesenhar o logotipo em texto vivo fora do cabeçalho da app.
- Não pôr o logotipo a cores sobre fotos movimentadas: usar a versão mono branca ou um fundo `bg`.
- Não juntar bandeira, mapa, padrões ou outros símbolos de Angola ao logotipo.
- Não usar o lima como cor de fundo de áreas grandes junto ao logotipo (a etiqueta perde-se).
