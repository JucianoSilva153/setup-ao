# Fase 1 — Telas na app

**Projeto:** setups.ao
**Estado:** Por começar
**Depende de:** aprovação de D1 a D6 ([guia geral](README.md#2-decisões-pendentes))
**Resultado:** tudo o que é novo no plano "comunidade primeiro" pode ser experimentado no telemóvel, com dados de exemplo.

Nada aqui precisa de backend. **Offline:** sim, em todas as etapas, desde que `web/node_modules` esteja instalado.

| Etapa | O quê | Depende de |
|---|---|---|
| 1.1 | Modelo e store preparados para setups incompletos | — |
| 1.2 | Publicar em 2 minutos e completar depois | 1.1, D1 |
| 1.3 | Boas-vindas | 1.2 |
| 1.4 | Imagem de partilha | 1.2, D5 |
| 1.5 | Setup da semana e desafios | 1.1, D2, D3 |
| 1.6 | Convites e "À espera de resposta" | 1.5, D4 |

---

## 1.1 Preparar modelo e store

Hoje toda a peça tem `acquisition` com preço. É isto que impede publicar depressa, e tudo o resto assenta aqui.

### Mudar em `core/models.ts`

```ts
export interface Acquisition {
  origin?: Origem; storeId?: string; date?: string; condition?: string;
  /** Os quatro existem juntos ou nenhum existe (decisão T3). */
  price?: { amount: number; currency: Moeda; rate: number; aoa: number };
  freight: number; taxes: number;
}

export interface Item {
  id: string; productId?: string; short: string; category?: Categoria;
  note?: string;                 // frase curta, até 140 caracteres
  acquisition?: Acquisition; pin?: Pin;
}

export interface WeeklyFeature { id: string; versionId: string; weekStart: string; note: string; createdBy: string; }

export interface Challenge {
  id: string; slug: string; title: string; description: string;
  startsAt: string; endsAt: string;
  maxBudgetAoa?: number; nicho?: Nicho;
  winnerVersionId?: string;
}
export interface ChallengeEntry { challengeId: string; versionId: string; userId: string; createdAt: string; }

export interface Invite {
  id: string; label: string; code: string; createdAt: string; expiresAt: string;
  usedBy?: string; usedAt?: string;
}
```

- Em `User`: `onboardedAt?: string; interests: Nicho[]; invitedBy?: string`.
- Em `SetupVersion`: `updatedAt?: string` e `nicho?: Nicho` (passa a opcional).
- Em `State`: `weekly`, `challenges`, `entries`, `invites`.

### Mudar em `core/format.ts`

```ts
export const temPreco = (i: Item) => !!i.acquisition?.price;
export const totalItem = (i: Item) =>
  i.acquisition?.price ? i.acquisition.price.aoa + i.acquisition.freight + i.acquisition.taxes : 0;

export type EstadoOrcamento = 'sem' | 'parcial' | 'completo';
export function estadoOrcamento(items: readonly Item[]): EstadoOrcamento {
  const n = items.filter(temPreco).length;
  return n === 0 ? 'sem' : n === items.length ? 'completo' : 'parcial';
}
```

Uma peça oferecida (origem "Presente") conta como tendo preço zero: grava `price` com `amount: 0`, para não deixar o orçamento incompleto para sempre.

### Corrigir quem lê `acquisition` diretamente

Depois da mudança, o compilador mostra cada sítio. Os principais:

| Ficheiro | O que muda |
|---|---|
| `shared/setup-card.ts` | Sem preço: não mostra valor nem barra de custos. Parcial: "desde 450.000 Kz". |
| `pages/setup.ts` e `setup.html` | Recibo com "sem preço" na linha; "Por origem" ignora peças sem origem; a `description` do SEO não diz "0 Kz". |
| `pages/comparar.ts` | Diferença de custo só quando as duas versões estão completas. Senão: "faltam preços". |
| `pages/feed.ts` | Filtro por orçamento só deixa passar `completo`. |
| `core/diff.ts` | `mesma()` compara data e valor opcionais. Duas peças sem dados só são a mesma com o mesmo `productId` ou o mesmo nome. |
| `pages/publicar/peca.ts` | Preço deixa de ser obrigatório. |
| `core/store.ts` | `sobreProduto` já ignora totais a zero; `loja()` aceita aquisição em falta. |

### Dados guardados no browser

O formato muda. Passa `CHAVE` para `sa-mock-v2`, para ninguém abrir a app com dados antigos e ecrãs partidos. Os dados de exemplo em `mock-data.ts` precisam de casos novos:

- um setup só com foto e título;
- um com peças sem preço e outro parcial;
- um Setup da semana atual e dois anteriores;
- um desafio aberto com orçamento, um aberto com nicho e um fechado com vencedor;
- três convites: por usar, usado e expirado.

**Pronto quando**

- [ ] `npm test` passa, com testes novos para `estadoOrcamento`, `totalItem` sem preço e `diferencas` com peças sem dados.
- [ ] O setup só com foto e título abre no feed, na página, em comparar e no perfil, sem "0 Kz", "NaN" ou espaços vazios.
- [ ] Com um filtro de orçamento ativo, os incompletos desaparecem e a contagem bate certo.

---

## 1.2 Publicar em 2 minutos e completar depois

### Rotas

| Rota | Quem vê | Tela |
|---|---|---|
| `/publicar` | Quem nunca publicou, com ou sem sessão | Nova tela rápida |
| `/publicar` | Quem já publicou | Escolha que existe hoje: partir da versão atual ou do zero |
| `/publicar/fotos`, `/pecas`, … | Versão nova | Assistente atual, sem mudanças |
| `/publicar/pronto` | Logo depois de publicar | Ecrã final |
| `/:handle/completar` | Dono, versão mais recente | Completar peças |

`:handle/completar` tem de vir **antes** de `:handle/:versao` em `app.routes.ts`, como já acontece com `comparar`.

### Tela rápida — `pages/publicar/rapida.ts`

De cima para baixo, numa coluna:

1. **Fotos.** Uma área grande "Escolher fotos" que abre a galeria (`<input type="file" accept="image/*" multiple>`). Sem `capture`: com ele, muitos telemóveis abrem só a câmara e escondem a galeria. Depois de escolhidas, a primeira fica grande e as outras em miniaturas por baixo. Máximo 8, reutilizando `Envios`.
2. **Marcar produtos.** A dica "Toca num produto para dizer o que é" aparece por cima da foto até ao primeiro toque.
3. **Título.** Obrigatório, até 80 caracteres.
4. **Nicho.** Chips, opcional.
5. **Aviso de privacidade.** O texto atual sobre morada e documentos, mais curto.
6. **Publicar.** Fixo em baixo. Ativo com uma foto e título.

Se ainda houver fotos a enviar, o botão diz "À espera das fotos" e publica sozinho quando acabarem.

### Marcar um produto — `pages/publicar/marcar.ts`

Componente com a foto e os marcadores. Entradas: `photo`, `items`. Saídas: `mudou`, `removeu`.

- O toque dá a posição em percentagem: `x = (evento.clientX - caixa.left) / caixa.width * 100`, limitada a 4–96, como já faz `peca.ts`.
- Abre uma `sa-sheet` com:
  - **O que é?** com sugestões do catálogo enquanto se escreve (a função `similaridade` já existe). O foco entra aqui.
  - **Uma frase (opcional)**, até 140 caracteres. Exemplo no campo: "Aguenta 3 horas sem luz".
  - **Guardar** e, ao editar, **Tirar**.
- `Enter` no nome guarda. Guardar fecha a folha e deixa a foto pronta para outro toque.
- Tocar num marcador existente abre-o para editar.
- **Outro produto**, por baixo da foto, abre a mesma folha sem posição.
- **Teclado:** quem não usa toque chega a tudo por "Outro produto". Os marcadores são `<button>` com o nome do produto.

Não pede categoria. Se o produto vier do catálogo, herda-a. Se não, fica sem categoria até alguém completar.

### Publicar sem conta

O rascunho tem de existir antes da conta.

- `drafts` passa a usar a chave `'visitante'` quando `meId` é nulo.
- Ao tocar em Publicar sem sessão: vai para `/criar-conta?voltar=/publicar`.
- Em `registar()` e `entrarComo()`: se existir rascunho de visitante e a conta não tiver um, passa para a conta. Se já tiver, pergunta qual manter.
- Ao voltar, a tela está como foi deixada e basta tocar em Publicar.

### Ecrã final — `/publicar/pronto`

"Está no ar." com a foto e três ações, por esta ordem:

1. **Partilhar** (1.4; até lá, partilha o endereço)
2. **Completar as peças**
3. **Participar no desafio** (só se houver um aberto e o setup cumprir a regra)

### Completar — `pages/completar.ts`

- Lista as peças da versão atual, com o que falta em cada uma: "sem preço", "sem loja".
- Tocar numa abre o formulário de `peca.ts`. Extrai dele o formulário para um componente sem dependência do rascunho, para servir os dois sítios.
- Juntar, corrigir e tirar peças gravam logo, com "Repor" no aviso, como hoje.
- Mostra o progresso em palavras: "4 de 6 peças com preço".
- Na página do setup, o dono vê "Completar" ao lado de "Nova versão", enquanto faltar alguma coisa.

Métodos novos no `Store`: `guardarPecaPublicada(versionId, item)` e `tirarPecaPublicada(versionId, itemId)`. Os dois recusam se a versão não for a mais recente ou não for do utilizador. Ao tirar uma peça com comentários, limpa o `itemId` desses comentários.

### Textos a mudar

- `passos.ts`, em Rever: "Para mudar algo, publicas outra versão" passa a "Podes corrigir peças depois. Publica outra versão quando o setup mudar."
- `Rever.falta`: deixa de exigir uma peça.

**Pronto quando**

- [ ] Uma pessoa que nunca viu a app publica 3 fotos, com 3 produtos marcados, em menos de 2 minutos, no telemóvel dela.
- [ ] Com uma foto e um título, publica.
- [ ] Sem sessão: escolher fotos, marcar, criar conta, voltar e publicar sem perder nada.
- [ ] Fechar a página a meio e voltar: o rascunho está lá.
- [ ] Completar uma peça não cria versão nova. Numa versão antiga, a ação não existe.
- [ ] Testes do `Store`: rascunho de visitante passa para a conta; `guardarPecaPublicada` recusa versão antiga e versão alheia; tirar uma peça mantém o comentário.

**Cuidados**

- Os dados de exemplo e as fotos vivem no `localStorage`, que tem cerca de 5 MB. Com 8 fotos por setup enche depressa. O aviso já existe; mantém `LADO_MAX` em 1000 nesta fase.
- `canvas.toDataURL('image/webp')` devolve **PNG** nos browsers que não codificam WebP (Safari, por exemplo), e o ficheiro fica enorme. Verifica o prefixo do resultado e, se não for WebP, gera JPEG com qualidade 0.8.

---

## 1.3 Boas-vindas

### Primeira visita, sem conta

Uma faixa no topo do feed, dentro de `feed.html`:

> **Setups reais de Angola.** Vê, pergunta e mostra o teu. · [Mostrar o meu] · [fechar]

- Aparece se não houver sessão e se `sa-boas-vindas` não existir no `localStorage`.
- O SSR não conhece o `localStorage`. Para a página não saltar, o servidor mostra sempre a faixa a visitantes, e um script curto no `index.html`, que corre antes do primeiro desenho, acrescenta uma classe ao `<html>` que a esconde se já foi fechada.

### Depois de criar conta — `/bem-vindo`

Uma pergunta: **O que te traz cá?**

| Resposta | O que acontece |
|---|---|
| Mostrar o meu setup | `/publicar` |
| Procurar ideias | Segundo passo: escolher nichos e até 5 pessoas para seguir. Depois, o feed com o nicho escolhido. |
| Tirar uma dúvida | `/perguntas`, com as respondidas no topo |

- "Agora não", sempre visível, leva ao feed.
- Qualquer saída grava `onboardedAt`. A tela não volta a aparecer.
- Quem criou conta com `?voltar=` não passa por aqui: volta ao que estava a fazer.
- Quem veio por convite vê "Convite de @handle" no topo e "Mostrar o meu setup" em destaque.

Com vários nichos escolhidos, o feed abre no primeiro. O filtro por vários nichos ao mesmo tempo fica de fora.

**Pronto quando**

- [ ] A faixa não aparece e desaparece ao carregar a página (nem com a rede em "Slow 3G").
- [ ] As três respostas e "Agora não" levam ao sítio certo.
- [ ] Criar conta a meio de publicar volta ao rascunho, sem passar pelas boas-vindas.
- [ ] Todo o percurso funciona só com teclado.

---

## 1.4 Imagem de partilha

### `core/imagem-partilha.ts`

```ts
export type FormatoPartilha = 'vertical' | 'retrato';   // 1080×1920 e 1080×1350
export async function gerarImagem(
  v: SetupVersion, u: User, formato: FormatoPartilha, comPreco: boolean,
): Promise<Blob>;
```

Desenha num `<canvas>`:

- a foto de capa a encher a largura, recortada ao centro;
- por baixo, título (até 2 linhas, com reticências), `@handle`, nicho e, se pedido, o total;
- em rodapé, o logótipo e `setups.ao/<handle>`.

Regras:

- As cores vêm dos tokens: `getComputedStyle(document.documentElement).getPropertyValue('--accent')`. Confirma os nomes em `docs/design/tokens`.
- Espera as fontes antes de desenhar: `await document.fonts.ready`.
- Sai em JPEG, qualidade 0.85, com menos de 500 KB.
- Quando as fotos vierem da CDN (Fase 2), a imagem precisa de `crossOrigin = 'anonymous'` e a CDN de CORS. Sem isso, o canvas bloqueia a exportação.

### Partilhar

Uma `sa-sheet` com pré-visualização, os dois formatos e "Mostrar o preço" (desligado). O botão:

```ts
const ficheiro = new File([blob], `setups-ao-${u.handle}.jpg`, { type: 'image/jpeg' });
if (navigator.canShare?.({ files: [ficheiro] })) await navigator.share({ files: [ficheiro], text: url });
else descarregar(ficheiro);
```

Gera a imagem **quando a folha abre**, não no toque em Partilhar. Alguns browsers recusam `navigator.share` se passar demasiado tempo entre o toque e a chamada.

Copiar o endereço continua disponível na mesma folha.

**Pronto quando**

- [ ] Chega ao WhatsApp e ao Instagram a partir de um Android e, se possível, de um iPhone.
- [ ] No computador, descarrega o ficheiro.
- [ ] Título com 80 caracteres e handle com 24 não saem da imagem.
- [ ] "Mostrar o preço" não aparece num setup sem preços.

---

## 1.5 Setup da semana e desafios

### Setup da semana

- **No feed:** um cartão maior acima da lista, só sem filtros ativos, com a frase da equipa.
- **`/semana`:** o atual e os anteriores, por data.
- **Na página do setup:** selo "Setup da semana · 12 out" na versão escolhida. Não passa para as versões seguintes.
- **Semana sem escolha:** o cartão não aparece. Nunca mostra o da semana anterior como se fosse desta.

A semana começa à segunda-feira, hora de Luanda (UTC+1, sem hora de verão). Põe o cálculo numa função `inicioDaSemana(d: Date): string` em `format.ts`, com testes.

### Desafios

| Rota | Conteúdo |
|---|---|
| `/desafios` | Aberto, próximos e fechados |
| `/desafios/:slug` | Tema, regra, prazo, participantes, vencedor |

Estado pelas datas: `agora < startsAt` é futuro, `agora < endsAt` é aberto, o resto é fechado.

**Participar** usa a versão atual do setup. Uma função pura decide, para ser testada e depois repetida no backend:

```ts
export function podeParticipar(c: Challenge, v: SetupVersion | undefined):
  { ok: true } | { ok: false; motivo: string; acao?: 'publicar' | 'completar' };
```

| Situação | Motivo mostrado | Ação |
|---|---|---|
| Sem setup | "Publica primeiro o teu setup." | Publicar |
| Nicho diferente | "Este desafio é para setups de Estudo." | — |
| Orçamento incompleto | "Faltam preços em 2 peças." | Completar |
| Acima do máximo | "O teu setup custa 420.000 Kz e o limite é 300.000 Kz." | — |

- Uma participação por pessoa. Pode sair até ao fim do prazo.
- Participantes ordenados por "Inspirador", com os empates por ordem de entrada.
- Entrada no feed: um cartão compacto com o tema e os dias que faltam. A navegação inferior não muda.

### Administração

Duas secções novas em `admin.ts`. O ficheiro já tem 146 linhas densas: cria `admin-semana.ts` e `admin-desafios.ts`.

- **Semana:** escolher entre os setups recentes, escrever a frase (até 140), escolher a semana.
- **Desafios:** criar, editar enquanto não abriu, declarar vencedor entre os 5 primeiros depois de fechar.

Cada ação entra no registo, como as do catálogo.

**Pronto quando**

- [ ] Testes: `inicioDaSemana` ao domingo à noite e à segunda de madrugada; `podeParticipar` nos quatro casos e no caso bom.
- [ ] Um desafio muda de aberto para fechado só pela data.
- [ ] Sem desafio aberto e sem Setup da semana, o feed fica igual ao de hoje.

---

## 1.6 Convites e "À espera de resposta"

### Entrar por convite

- `/convite/:codigo` valida e leva a `/criar-conta?convite=…`, com "Convite de @handle".
- Código usado, expirado ou inexistente: uma mensagem única, "Este convite já não serve. Pede outro a quem to enviou."
- Um interruptor em Definições > Demonstração, "Registo só com convite". Ligado, `/criar-conta` sem convite explica que a plataforma ainda está a preparar a abertura e deixa ver os setups.

### Administração

- **Convites:** escrever para quem é (só para a equipa), gerar e copiar a mensagem pronta para o WhatsApp. Lista com estado: por usar, entrou, publicou, expirou.
- **À espera de resposta:** setups cuja versão atual não tem comentário de outra pessoa, do mais antigo para o mais recente, com o tempo de espera. Passa a vermelho às 24 horas.

Mensagem de convite, editável antes de copiar:

> Olá! Estamos a juntar setups reais de Angola em setups.ao antes de abrir a toda a gente, e gostava de ver o teu lá. Basta uma foto: {link}

**Pronto quando**

- [ ] Um convite só serve uma vez.
- [ ] O comentário do próprio autor não tira o setup da lista de espera.
- [ ] O percurso completo funciona: gerar, abrir o link noutro browser, criar conta, publicar, e o convite passa a "publicou".

---

## Fim da fase

- [ ] As seis etapas prontas e vistas no telemóvel com `npm run telemovel`.
- [ ] `npm run build` sem avisos. O bundle inicial não passa dos 115 kB atuais por mais de 10 kB.
- [ ] As telas novas estão descritas em `docs/design/02-telas-e-fluxos.md`.
- [ ] O Juciano aprovou as telas. Só depois as etapas 2.3, 2.6, 2.7, 3.7 e 3.8 ficam com o contrato fechado.

## Fora desta fase

Votação pública, pontos, mensagens privadas, vários nichos no mesmo filtro, modelos de imagem de partilha à escolha, arrastar marcadores.
