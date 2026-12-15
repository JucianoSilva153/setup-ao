import React from 'react';
import {AbsoluteFill} from 'remotion';
import {AO_GLYPHS, SETUPS_GLYPHS, SYMBOL_S, TAG} from '../paths';
import {COLORS, LOGO_CENTER, Theme} from '../brand';

export type GlyphState = {opacity: number; dx?: number; dy?: number; scale?: number};
export type RectState = {x: number; y: number; w: number; h: number; rx: number; opacity: number};

export type LogoState = {
  letters: GlyphState[]; // 6 glifos de "setups"
  tag: RectState; // etiqueta lima
  ao: GlyphState[]; // ".", "a", "o"
  center?: {x: number; y: number}; // ponto do logotipo que fica no centro do ecrã
  scale?: number; // escala extra (1 = tamanho final)
};

export const FINAL_TAG: RectState = {...TAG, opacity: 1};

/** Estado final, parado. */
export const restingLogo = (): LogoState => ({
  letters: SETUPS_GLYPHS.map(() => ({opacity: 1})),
  tag: FINAL_TAG,
  ao: AO_GLYPHS.map(() => ({opacity: 1})),
});

// Centro aproximado de cada glifo, para escalar no sítio
const GLYPH_CX = [28.75, 84.45, 134.35, 183, 243, 298.65];
const AO_CX = [351.94, 387.3, 432.74];

const glyph = (d: string, s: GlyphState, fill: string, cx: number, key: number) => {
  const k = s.scale ?? 1;
  return (
    <path
      key={key}
      d={d}
      fill={fill}
      opacity={s.opacity}
      transform={`translate(${s.dx ?? 0} ${s.dy ?? 0}) translate(${cx} -27) scale(${k}) translate(${-cx} 27)`}
    />
  );
};

export const Logo: React.FC<{
  state: LogoState;
  theme: Theme;
  background: boolean;
  /** largura do logotipo em px, no estado final */
  width: number;
  compWidth: number;
  compHeight: number;
}> = ({state, theme, background, width, compWidth, compHeight}) => {
  const ink = COLORS[theme].ink;
  const base = width / 462.68;
  const s = base * (state.scale ?? 1);
  const c = state.center ?? LOGO_CENTER;
  const t = state.tag;
  return (
    <AbsoluteFill style={{backgroundColor: background ? COLORS[theme].bg : 'transparent'}}>
      <svg width={compWidth} height={compHeight} viewBox={`0 0 ${compWidth} ${compHeight}`}>
        <g transform={`translate(${compWidth / 2} ${compHeight / 2}) scale(${s}) translate(${-c.x} ${-c.y})`}>
          {SETUPS_GLYPHS.map((d, i) => glyph(d, state.letters[i], ink, GLYPH_CX[i], i))}
          <rect x={t.x} y={t.y} width={Math.max(0, t.w)} height={Math.max(0, t.h)} rx={t.rx} fill={COLORS.accent} opacity={t.opacity} />
          {AO_GLYPHS.map((d, i) => glyph(d, state.ao[i], COLORS.onAccent, AO_CX[i], i + 10))}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

// ---------- Símbolo "s." (coordenadas do ícone 512×512) ----------
export const SYMBOL_DOT = {x: 331.28, y: 299.93, w: 67.89, h: 67.89, rx: 12.22};
export const SYMBOL_S_PATH = SYMBOL_S;
