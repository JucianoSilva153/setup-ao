// Gera as animações Lottie (L1, L3, L5, A1) a partir dos mesmos caminhos do logotipo.
// Uso: node lottie/gerar-lottie.mjs  → out/logotipo/lottie/*.json
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const B = JSON.parse(fs.readFileSync(path.join(root, 'brand.json'), 'utf8'));
const OUT = path.join(root, 'out/logotipo/lottie');
fs.mkdirSync(OUT, {recursive: true});

const hex = (h) => [1, 3, 5].map((i) => +(parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4)).concat(1);
const C = {accent: hex('#D4F25A'), onAccent: hex('#121212'), inverse: hex('#121212'), white: hex('#FFFFFF'),
  claro: hex('#121212'), escuro: hex('#F2F2EE')};
const EASE = {o: [0.2, 0], i: [0, 1]}; // cubic-bezier(0.2,0,0,1)
const EASE_IN = {o: [0.4, 0], i: [1, 1]};
const IN_OUT = {o: [0.45, 0], i: [0.55, 1]};
const r2 = (n) => Math.round(n * 100) / 100;

// ---- SVG path → formas Lottie ----
function svgToShapes(d) {
  const toks = d.match(/[MLHVQZ]|-?\d*\.?\d+/gi);
  const shapes = [];
  let cur = null, x = 0, y = 0, cmd = null, i = 0;
  const num = () => parseFloat(toks[i++]);
  const push = (nx, ny, c1, c2) => {
    const last = cur.v.length - 1;
    cur.o[last] = c1 ? [r2(c1[0] - cur.v[last][0]), r2(c1[1] - cur.v[last][1])] : [0, 0];
    cur.v.push([r2(nx), r2(ny)]);
    cur.i.push(c2 ? [r2(c2[0] - nx), r2(c2[1] - ny)] : [0, 0]);
    cur.o.push([0, 0]);
    x = nx; y = ny;
  };
  while (i < toks.length) {
    if (/[A-Z]/i.test(toks[i])) cmd = toks[i++].toUpperCase();
    if (cmd === 'M') { cur = {v: [], i: [], o: [], c: true}; shapes.push(cur); x = num(); y = num(); cur.v.push([r2(x), r2(y)]); cur.i.push([0, 0]); cur.o.push([0, 0]); cmd = 'L'; }
    else if (cmd === 'L') push(num(), num());
    else if (cmd === 'H') push(num(), y);
    else if (cmd === 'V') push(x, num());
    else if (cmd === 'Q') {
      const qx = num(), qy = num(), nx = num(), ny = num();
      push(nx, ny, [x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y)], [nx + (2 / 3) * (qx - nx), ny + (2 / 3) * (qy - ny)]);
    } else if (cmd === 'Z') {
      const f = cur.v[0], l = cur.v[cur.v.length - 1];
      if (cur.v.length > 1 && Math.abs(f[0] - l[0]) < 0.01 && Math.abs(f[1] - l[1]) < 0.01) {
        cur.i[0] = cur.i.pop(); cur.v.pop(); const lo = cur.o.pop(); cur.o[cur.o.length - 1] = cur.o[cur.o.length - 1]; void lo;
      }
      x = cur.v[0][0]; y = cur.v[0][1];
      cmd = null;
    } else i++;
  }
  // depois de fechar, o último "o" pertence ao segmento de fecho; garantir comprimento igual
  return shapes.map((s) => ({ty: 'sh', ks: {a: 0, k: s}}));
}

// ---- Animação de propriedades ----
const st = (v) => ({a: 0, k: v});
/** keys: [[frame, valor], ...]; ease por segmento (ou um para todos) */
function an(keys, ease = EASE) {
  const dims = Array.isArray(keys[0][1]) ? keys[0][1].length : 1;
  const arr = (v) => (Array.isArray(v) ? v : [v]);
  return {a: 1, k: keys.map(([t, v], idx) => {
    const e = Array.isArray(ease) ? ease[idx] : ease;
    if (idx === keys.length - 1) return {t, s: arr(v)};
    return {t, s: arr(v), o: {x: Array(dims).fill(e.o[0]), y: Array(dims).fill(e.o[1])}, i: {x: Array(dims).fill(e.i[0]), y: Array(dims).fill(e.i[1])}};
  })};
}
const tr = () => ({ty: 'tr', p: st([0, 0]), a: st([0, 0]), s: st([100, 100]), r: st(0), o: st(100), sk: st(0), sa: st(0)});
const fill = (c, o = st(100)) => ({ty: 'fl', c: st(c), o, r: 1});
const ks = ({o = st(100), p = st([0, 0, 0]), a = st([0, 0, 0]), s = st([100, 100, 100])} = {}) => ({o, r: st(0), p, a, s});
let IND = 1;
const layer = (nm, shapes, k, op, extra = {}) => ({ddd: 0, ind: IND++, ty: 4, nm, sr: 1, ks: ks(k), ao: 0, shapes, ip: 0, op, st: 0, bm: 0, ...extra});
const nullLayer = (nm, k, op) => ({ddd: 0, ind: IND++, ty: 3, nm, sr: 1, ks: ks(k), ao: 0, ip: 0, op, st: 0, bm: 0});
const anim = (nm, w, h, op, layers) => ({v: '5.7.4', fr: 30, ip: 0, op, w, h, nm, ddd: 0, assets: [], layers: layers.reverse()});
const glyph = (d, c) => [{ty: 'gr', nm: 'glifo', it: [...svgToShapes(d), fill(c), tr()]}];
const rect = (size, pos, rnd, c) => [{ty: 'gr', nm: 'etiqueta', it: [{ty: 'rc', d: 1, s: size, p: pos, r: rnd}, fill(c), tr()]}];

const TAG = B.tag;
const TAG_C = [TAG.x + TAG.w / 2, TAG.y + TAG.h / 2];
const DOT = {x: 346.5, y: -14.52, w: 10.88};
const DOT_C = [DOT.x + DOT.w / 2, DOT.y + DOT.w / 2];
const LOGO_C = [3.9 + 462.68 / 2, -69 + 44];

// ---------- L1 ----------
function L1(theme) {
  IND = 1;
  const W = 1600, H = 480, OP = 90, k = (1300 / 462.68) * 100;
  const parent = nullLayer('logotipo', {p: st([W / 2, H / 2, 0]), a: st([...LOGO_C, 0]), s: st([k, k, 100])}, OP);
  const L = [parent];
  B.setups.forEach((d, i) => L.push(layer(`letra ${i + 1}`, glyph(d, C[theme]),
    {o: an([[3 * i, 0], [3 * i + 10, 100]]), p: an([[3 * i, [0, 14, 0]], [3 * i + 10, [0, 0, 0]]])}, OP, {parent: parent.ind})));
  L.push(layer('etiqueta .ao', rect(
    an([[20, [0, 0]], [26, [DOT.w, DOT.w]], [40, [TAG.w, TAG.h]]]),
    an([[26, DOT_C], [40, TAG_C]]),
    an([[26, 2], [40, TAG.rx]]), C.accent), {}, OP, {parent: parent.ind}));
  B.ao.forEach((d, i) => L.push(layer(`.ao ${i + 1}`, glyph(d, C.onAccent),
    {o: an([[36 + 3 * i, 0], [44 + 3 * i, 100]]), p: an([[36 + 3 * i, [-8, 0, 0]], [44 + 3 * i, [0, 0, 0]]])}, OP, {parent: parent.ind})));
  return anim(`L1 assinatura ${theme}`, W, H, OP, L);
}

// ---------- L4 / A1 (símbolo → logotipo) ----------
function L4(theme, speed, nm) {
  IND = 1;
  const W = 1600, H = 480, k = (1300 / 462.68) * 100;
  const T = (f) => Math.round((f / speed) * 100) / 100;
  const OP = Math.round(T(84 * (speed > 1 ? 0.75 : 1)));
  const S_DOT = {x: 58.6, y: -15.8, w: 17};
  const S_C = [(3.9 + 75.6) / 2, (-54.8 + 1.2) / 2];
  const parent = nullLayer('logotipo', {p: st([W / 2, H / 2, 0]),
    a: an([[T(14), [...S_C, 0]], [T(34), [...LOGO_C, 0]]]),
    s: an([[T(14), [k * 2.4, k * 2.4, 100]], [T(34), [k, k, 100]]])}, OP);
  const L = [parent];
  B.setups.forEach((d, i) => {
    const t0 = i === 0 ? 0 : 16 + 3 * i, dur = i === 0 ? 8 : 9;
    L.push(layer(`letra ${i + 1}`, glyph(d, C[theme]), {
      o: an([[T(t0), 0], [T(t0 + dur), 100]]),
      p: i === 0 ? st([0, 0, 0]) : an([[T(t0), [-10, 0, 0]], [T(t0 + dur), [0, 0, 0]]])}, OP, {parent: parent.ind}));
  });
  const sc = [S_DOT.x + S_DOT.w / 2, S_DOT.y + S_DOT.w / 2];
  L.push(layer('ponto → etiqueta', rect(
    an([[T(2), [0, 0]], [T(8), [S_DOT.w, S_DOT.w]], [T(16), [S_DOT.w, S_DOT.w]], [T(34), [TAG.w, TAG.h]]]),
    an([[T(16), sc], [T(34), TAG_C]]),
    an([[T(16), 3.06], [T(34), TAG.rx]]), C.accent), {}, OP, {parent: parent.ind}));
  B.ao.forEach((d, i) => L.push(layer(`.ao ${i + 1}`, glyph(d, C.onAccent),
    {o: an([[T(30 + 3 * i), 0], [T(38 + 3 * i), 100]]), p: an([[T(30 + 3 * i), [-8, 0, 0]], [T(38 + 3 * i), [0, 0, 0]]])}, OP, {parent: parent.ind})));
  return anim(nm, W, H, OP, L);
}

// ---------- L3 (símbolo, mosaico) ----------
const SD = {x: 331.28, y: 299.93, w: 67.89, rx: 12.22};
const SD_C = [SD.x + SD.w / 2, SD.y + SD.w / 2];
function L3() {
  IND = 1;
  const OP = 60;
  const tile = layer('mosaico', [{ty: 'gr', nm: 'mosaico', it: [{ty: 'rc', d: 1, s: st([512, 512]), p: st([256, 256]), r: st(115.2)}, fill(C.inverse), tr()]}],
    {o: an([[0, 0], [8, 100]]), a: st([256, 256, 0]), p: st([256, 256, 0]), s: an([[0, [92, 92, 100]], [8, [100, 100, 100]]])}, OP);
  const s = layer('s', [{ty: 'gr', nm: 's', it: [
    ...svgToShapes(B.symbol.s),
    {ty: 'tm', s: st(0), e: an([[6, 0], [24, 100]]), o: st(0), m: 1},
    {ty: 'st', c: st(C.white), o: an([[24, 100], [30, 0]]), w: st(6), lc: 2, lj: 2},
    fill(C.white, an([[18, 0], [26, 100]])), tr()]}], {}, OP, {parent: tile.ind});
  const dot = layer('ponto', [{ty: 'gr', nm: 'ponto', it: [{ty: 'rc', d: 1, s: st([SD.w, SD.w]), p: st([0, 0]), r: st(SD.rx)}, fill(C.accent), tr()]}],
    {o: an([[23, 0], [24, 100]]), p: an([[24, [SD_C[0], SD_C[1] - 150, 0]], [31, [...SD_C, 0]]], EASE_IN),
      s: an([[31, [114, 114, 100]], [36, [100, 100, 100]]])}, OP, {parent: tile.ind});
  return anim('L3 símbolo', 512, 512, OP, [tile, s, dot]);
}
// Nota: o traço (tm) corta também o preenchimento; por isso o preenchimento usa uma cópia sem corte.
function fixL3(a) {
  const sLayer = a.layers.find((l) => l.nm === 's');
  const g = sLayer.shapes[0];
  const paths = g.it.filter((x) => x.ty === 'sh');
  const fillG = {ty: 'gr', nm: 's preenchido', it: [...paths, g.it.find((x) => x.ty === 'fl'), tr()]};
  const strokeG = {ty: 'gr', nm: 's traço', it: [...paths, g.it.find((x) => x.ty === 'tm'), g.it.find((x) => x.ty === 'st'), tr()]};
  sLayer.shapes = [strokeG, fillG];
  return a;
}

// ---------- L5 (loop) ----------
function L5(theme) {
  IND = 1;
  const OP = 60;
  const s = layer('s', [{ty: 'gr', nm: 's', it: [...svgToShapes(B.symbol.s), fill(C[theme]), tr()]}], {}, OP);
  const dot = layer('ponto', [{ty: 'gr', nm: 'ponto', it: [{ty: 'rc', d: 1, s: st([SD.w, SD.w]), p: st([0, 0]), r: st(SD.rx)}, fill(C.accent), tr()]}],
    {p: st([...SD_C, 0]), o: an([[0, 100], [30, 65], [60, 100]], IN_OUT), s: an([[0, [100, 100, 100]], [30, [108, 108, 100]], [60, [100, 100, 100]]], IN_OUT)}, OP);
  return anim(`L5 loop ${theme}`, 512, 512, OP, [s, dot]);
}

const files = {
  'L1-assinatura-claro.json': L1('claro'),
  'L1-assinatura-escuro.json': L1('escuro'),
  'L3-simbolo.json': fixL3(L3()),
  'L4-simbolo-logotipo-claro.json': L4('claro', 1, 'L4 símbolo para logotipo claro'),
  'L4-simbolo-logotipo-escuro.json': L4('escuro', 1, 'L4 símbolo para logotipo escuro'),
  'A1-arranque-claro.json': L4('claro', 2.3, 'A1 arranque da app claro'),
  'A1-arranque-escuro.json': L4('escuro', 2.3, 'A1 arranque da app escuro'),
  'L5-loop-claro.json': L5('claro'),
  'L5-loop-escuro.json': L5('escuro'),
};

// ---------- A2 · Estados animados da app ----------
const ink = (t) => (t === 'claro' ? C.claro : C.escuro);
const line = (t) => hex(t === 'claro' ? '#8E8E87' : '#6B6B65');
const g = (nm, it) => ({ty: 'gr', nm, it: [...it, tr()]});
const stroke = (c, w, o = st(100)) => ({ty: 'st', c: st(c), o, w: st(w), lc: 2, lj: 2});

// Guardado: o marcador desenha-se, enche e dá um pequeno estalo. 96×96, 0,7 s.
function guardado(t) {
  IND = 1;
  const OP = 21;
  const bm = svgToShapes('M6 3 H18 V21 L12 17 L6 21 Z');
  const L = layer('guardar', [
    g('traço', [...bm, {ty: 'tm', s: st(0), e: an([[0, 0], [10, 100]]), o: st(0), m: 1}, stroke(ink(t), 2)]),
    g('cheio', [...bm, fill(ink(t), an([[8, 0], [12, 100]]))]),
  ], {a: st([12, 12, 0]), p: st([48, 48, 0]), s: an([[10, [300, 300, 100]], [14, [340, 340, 100]], [20, [300, 300, 100]]])}, OP);
  return anim(`A2 guardado ${t}`, 96, 96, OP, [L]);
}

// Versão publicada: a etiqueta lima cresce a partir do ponto e o visto desenha-se dentro. 160×64, 0,8 s.
function publicado() {
  IND = 1;
  const OP = 24;
  const tag = layer('etiqueta', rect(an([[0, [12, 12]], [4, [16, 16]], [14, [120, 48]]]), st([80, 32]), an([[4, 3], [14, 10]]), C.accent), {}, OP);
  const check = layer('visto', [g('visto', [...svgToShapes('M64 32 L76 43 L97 21'), {ty: 'tm', s: st(0), e: an([[12, 0], [22, 100]]), o: st(0), m: 1}, stroke(C.onAccent, 6)])], {}, OP);
  // svgToShapes fecha sempre: o visto é aberto
  check.shapes[0].it[0].ks.k.c = false;
  return anim('A2 versão publicada', 160, 64, OP, [tag, check]);
}

// Lista vazia: três cartões em contorno entram um a um e o ponto lima pulsa (loop a partir do frame 30). 200×160.
function vazio(t) {
  IND = 1;
  const OP = 90;
  const cards = [0, 1, 2].map((i) => layer(`cartão ${i + 1}`, [g('cartão', [{ty: 'rc', d: 1, s: st([150, 32]), p: st([100, 34 + i * 44]), r: st(8)},
    {...stroke(line(t), 3), d: [{n: 'd', nm: 'traço', v: st(8)}, {n: 'g', nm: 'espaço', v: st(8)}]}])],
    {o: an([[i * 6, 0], [i * 6 + 10, 100]]), p: an([[i * 6, [0, 10, 0]], [i * 6 + 10, [0, 0, 0]]])}, OP));
  const dot = layer('ponto', [g('ponto', [{ty: 'rc', d: 1, s: st([16, 16]), p: st([0, 0]), r: st(3)}, fill(C.accent)])],
    {p: st([166, 122, 0]), o: an([[20, 0], [26, 100]]), s: an([[30, [100, 100, 100]], [60, [125, 125, 100]], [90, [100, 100, 100]]], IN_OUT)}, OP);
  return anim(`A2 lista vazia ${t}`, 200, 160, OP, [...cards, dot]);
}
Object.assign(files, {
  'A2-guardado-claro.json': guardado('claro'),
  'A2-guardado-escuro.json': guardado('escuro'),
  'A2-publicado.json': publicado(),
  'A2-vazio-claro.json': vazio('claro'),
  'A2-vazio-escuro.json': vazio('escuro'),
  'A2-carregamento-claro.json': L5('claro'),
  'A2-carregamento-escuro.json': L5('escuro'),
});

for (const [f, a] of Object.entries(files)) {
  const s = JSON.stringify(a);
  fs.writeFileSync(path.join(OUT, f), s);
  console.log(f, (s.length / 1024).toFixed(1) + ' KB', 'frames', a.op);
}
