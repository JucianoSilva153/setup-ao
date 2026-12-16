import { Item } from './models';

export function milhares(n: number): string {
  const s = Math.round(Math.abs(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return n < 0 ? `−${s}` : s;
}
/** Valor na moeda original, com cêntimos quando os há: 1.250,50. */
export function valorOriginal(n: number): string {
  const cent = Math.round((n % 1) * 100);
  return milhares(Math.trunc(n)) + (cent ? `,${String(cent).padStart(2, '0')}` : '');
}
export const kz = (n: number) => `${milhares(n)} Kz`;
export const delta = (n: number) => (n > 0 ? `+${kz(n)}` : n === 0 ? 'sem diferença' : kz(n));

export function kzCurto(n: number): string {
  return n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(n % 1_000_000 ? 1 : 0).replace('.', ',')}M`
    : `${Math.round(n / 1000)}k`;
}

/** Lê "1.250,50" → 1250.5. O ponto só é separador de milhares quando agrupa três algarismos. */
export function lerNumero(v: string | number | null | undefined): number {
  if (typeof v === 'number') return v;
  const s = (v ?? '').replace(/[^\d.,]/g, '');
  const norm = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)
    ? s.replace(/\./g, '').replace(',', '.')
    : s.replace(',', '.');
  const n = Number(norm);
  return Number.isFinite(n) ? n : 0;
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
/** Aceita "2026-08" ou uma data ISO completa. */
export function mesAno(d: string): string {
  const [a, m] = d.split('-');
  return m ? `${MESES[Number(m) - 1]} ${a}` : '—';
}

export function haQuanto(iso: string): string {
  const min = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  if (d < 7) return d === 1 ? 'há 1 dia' : `há ${d} dias`;
  if (d < 35) {
    const s = Math.round(d / 7);
    return s === 1 ? 'há 1 semana' : `há ${s} semanas`;
  }
  return mesAno(iso);
}

export const plural = (n: number, um: string, muitos: string) =>
  `${milhares(n)} ${n === 1 ? um : muitos}`;

export const totalItem = (i: Item) =>
  i.acquisition.priceAoa + i.acquisition.freight + i.acquisition.taxes;
export const total = (items: readonly Item[]) => items.reduce((s, i) => s + totalItem(i), 0);

export const semAcentos = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function trigramas(s: string): Set<string> {
  const out = new Set<string>();
  for (const w of semAcentos(s)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)) {
    const p = `  ${w} `;
    for (let i = 0; i < p.length - 2; i++) out.add(p.slice(i, i + 3));
  }
  return out;
}
/** Aproximação do word_similarity do pg_trgm: parte dos trigramas de `a` que existem em `b`. */
export function similaridade(a: string, b: string): number {
  const A = trigramas(a);
  const B = trigramas(b);
  if (!A.size) return 0;
  let comuns = 0;
  A.forEach((t) => B.has(t) && comuns++);
  return comuns / A.size;
}
