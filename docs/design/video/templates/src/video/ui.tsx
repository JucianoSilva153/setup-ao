import React from 'react';
import {continueRender, delayRender, staticFile, useVideoConfig} from 'remotion';
import {COLORS, EASE_IN, Theme, p} from '../brand';
import {ICONS} from '../icons';

// ---------- Fontes (Geist e Geist Mono, as mesmas da app) ----------
let fontsReady = false;
if (typeof window !== 'undefined' && !fontsReady) {
  const h = delayRender('fontes Geist');
  const faces = [
    new FontFace('Geist', `url(${staticFile('fonts/Geist-Variable.woff2')}) format('woff2')`, {weight: '100 900'}),
    new FontFace('Geist Mono', `url(${staticFile('fonts/GeistMono-Variable.woff2')}) format('woff2')`, {weight: '100 900'}),
  ];
  Promise.all(faces.map((f) => f.load())).then((loaded) => {
    loaded.forEach((f) => document.fonts.add(f));
    fontsReady = true;
    continueRender(h);
  });
}
export const SANS = "Geist, system-ui, sans-serif";
export const MONO = "'Geist Mono', ui-monospace, monospace";

// ---------- Cores por tema (tokens) ----------
export const UI = {
  escuro: {bg: '#0E0E0D', surface: '#161615', sunken: '#1C1C1A', line: '#2C2C29', ink: '#F2F2EE', muted: '#A3A39C', accentText: '#D4F25A', avatar: ['#2F3A28', '#3D3426', '#26313D', '#3A2A39']},
  claro: {bg: '#FAFAF8', surface: '#FFFFFF', sunken: '#F6F6F2', line: '#E6E6E1', ink: '#121212', muted: '#5F5F5A', accentText: '#4A6400', avatar: ['#DCE3D3', '#E5DCCB', '#D3DDE6', '#E3D6E2']},
};
export const ACCENT = COLORS.accent;
export type Pal = (typeof UI)['escuro'];

// ---------- Zonas seguras ----------
/** Margens a respeitar. No 9:16 evita-se a coluna direita e os 20% de baixo (botões do TikTok/Instagram). */
export const useSafe = () => {
  const {width, height} = useVideoConfig();
  const vertical = height > width;
  return vertical
    ? {vertical, w: width, h: height, left: 64, right: 160, top: 220, bottom: 400}
    : {vertical, w: width, h: height, left: 96, right: 96, top: 72, bottom: 88};
};

// ---------- Entrada e saída ----------
/** inn: 0→1 na entrada; out: 0→1 na saída (nos últimos outLen frames). */
export const inOut = (f: number, total: number, inStart = 0, inLen = 12, outLen = 10) => ({
  inn: p(f, inStart, inLen),
  out: p(f, total - outLen, outLen, EASE_IN),
});

// ---------- Ícone (da pasta icons/) ----------
export const Icon: React.FC<{name: string; size: number; color: string; stroke?: number; fill?: string}> = ({name, size, color, stroke = 2, fill = 'none'}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
    style={{display: 'block', flex: 'none'}} dangerouslySetInnerHTML={{__html: ICONS[name] ?? ''}} />
);

// ---------- Números ----------
/** 385000 → "385 000" (espaço fino como separador de milhares, como em pt-AO) */
export const fmt = (n: number, dec = 0) => {
  const [i, d] = n.toFixed(dec).split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (d ? ',' + d : '');
};
export const kz = (n: number) => `${fmt(n)} Kz`;

// ---------- Etiqueta lima (o gesto da marca) ----------
/** A etiqueta cresce a partir de um ponto quadrado e o texto encaixa nela. t: 0→1 */
export const LimeTag: React.FC<{text: string; size: number; t: number; mono?: boolean}> = ({text, size, t, mono = true}) => {
  const pad = size * 0.42;
  const w = text.length * size * (mono ? 0.6 : 0.56) + pad * 2;
  const h = size * 1.5;
  const dot = h * 0.34;
  const grow = Math.min(1, Math.max(0, (t - 0.15) / 0.55));
  const pop = Math.min(1, t / 0.15);
  const textT = Math.min(1, Math.max(0, (t - 0.55) / 0.45));
  const cw = dot + (w - dot) * grow;
  const ch = dot + (h - dot) * grow;
  return (
    <div style={{position: 'relative', width: w, height: h, flex: 'none'}}>
      <div style={{position: 'absolute', left: 0, top: (h - ch) / 2, width: cw * (grow > 0 ? 1 : pop), height: ch * (grow > 0 ? 1 : pop),
        background: ACCENT, borderRadius: Math.max(3, ch * 0.2), opacity: t > 0 ? 1 : 0}} />
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: mono ? MONO : SANS, fontWeight: 600, fontSize: size, color: COLORS.onAccent, letterSpacing: mono ? 0 : '-0.01em',
        opacity: textT, transform: `translateX(${(1 - textT) * -size * 0.3}px)`, whiteSpace: 'nowrap'}}>{text}</div>
    </div>
  );
};

/** Cartão base: superfície do tema, linha fina, sem sombra (regra do design system). */
export const cardStyle = (pal: Pal, radius = 16): React.CSSProperties => ({
  background: pal.surface, border: `1.5px solid ${pal.line}`, borderRadius: radius,
});

export const themeOf = (t?: Theme) => UI[t ?? 'escuro'];
export {p, EASE_IN};
