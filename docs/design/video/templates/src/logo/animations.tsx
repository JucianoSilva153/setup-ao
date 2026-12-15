import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {AO_DOT, COLORS, EASE_IN, LOGO_CENTER, Theme, lerp, p} from '../brand';
import {AO_GLYPHS, SETUPS_GLYPHS, TAG} from '../paths';
import {FINAL_TAG, Logo, LogoState, RectState, SYMBOL_DOT, SYMBOL_S_PATH} from './Logo';

export type LogoProps = {theme: Theme; background: boolean; logoWidth: number};

const lerpRect = (a: RectState, b: RectState, t: number): RectState => ({
  x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t),
  rx: lerp(a.rx, b.rx, t), opacity: lerp(a.opacity, b.opacity, t),
});

const DOT_RECT: RectState = {...AO_DOT, rx: 2, opacity: 1};

/** L1 · Assinatura principal: "setups" entra letra a letra, a etiqueta cresce a partir do ponto, ".ao" encaixa. */
export const l1State = (f: number): LogoState => {
  const pop = p(f, 20, 6);
  const grow = p(f, 26, 14);
  const dotScaled: RectState = {
    ...DOT_RECT,
    x: AO_DOT.x + (AO_DOT.w * (1 - pop)) / 2, y: AO_DOT.y + (AO_DOT.h * (1 - pop)) / 2,
    w: AO_DOT.w * pop, h: AO_DOT.h * pop, opacity: pop > 0 ? 1 : 0,
  };
  return {
    letters: SETUPS_GLYPHS.map((_, i) => {
      const t = p(f, 3 * i, 10);
      return {opacity: t, dy: (1 - t) * 14};
    }),
    tag: grow > 0 ? lerpRect(dotScaled, FINAL_TAG, grow) : dotScaled,
    ao: AO_GLYPHS.map((_, i) => {
      const t = p(f, 36 + i * 3, 8);
      return {opacity: t, dx: (1 - t) * -8};
    }),
  };
};

/** L2 · Assinatura curta: a etiqueta ".ao" desliza, "setups" aparece num corte seco. */
export const l2State = (f: number): LogoState => {
  const t = p(f, 0, 10);
  const cut = f >= 8 ? 1 : 0;
  return {
    letters: SETUPS_GLYPHS.map(() => ({opacity: cut})),
    tag: {...FINAL_TAG, x: TAG.x + (1 - t) * 40, opacity: t},
    ao: AO_GLYPHS.map(() => ({opacity: t, dx: (1 - t) * 40})),
  };
};

// "s." dentro do logotipo: ponto lima com a proporção do símbolo
const S_DOT: RectState = {x: 58.6, y: -15.8, w: 17, h: 17, rx: 3.06, opacity: 1};
const S_DOT_CENTER = {x: (3.9 + 75.6) / 2, y: (-54.8 + 1.2) / 2};

/** L4 · Do símbolo ao logotipo: "s." abre-se em "setups.ao"; o ponto lima vira a etiqueta. */
export const l4State = (f: number, speed = 1): LogoState => {
  const F = f * speed;
  const intro = p(F, 0, 8);
  const move = p(F, 14, 20);
  const dotPop = p(F, 2, 6);
  const dot: RectState = {
    ...S_DOT,
    x: S_DOT.x + (S_DOT.w * (1 - dotPop)) / 2, y: S_DOT.y + (S_DOT.h * (1 - dotPop)) / 2,
    w: S_DOT.w * dotPop, h: S_DOT.h * dotPop, opacity: dotPop > 0 ? 1 : 0,
  };
  return {
    center: {x: lerp(S_DOT_CENTER.x, LOGO_CENTER.x, move), y: lerp(S_DOT_CENTER.y, LOGO_CENTER.y, move)},
    scale: lerp(2.4, 1, move),
    letters: SETUPS_GLYPHS.map((_, i) => {
      if (i === 0) return {opacity: intro};
      const t = p(F, 16 + 3 * i, 9);
      return {opacity: t, dx: (1 - t) * -10};
    }),
    tag: lerpRect(dot, FINAL_TAG, p(F, 16, 18)),
    ao: AO_GLYPHS.map((_, i) => {
      const t = p(F, 30 + i * 3, 8);
      return {opacity: t, dx: (1 - t) * -8};
    }),
  };
};

const makeLogoComp = (fn: (f: number) => LogoState): React.FC<LogoProps> => ({theme, background, logoWidth}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return <Logo state={fn(f)} theme={theme} background={background} width={logoWidth} compWidth={width} compHeight={height} />;
};

export const L1Assinatura = makeLogoComp(l1State);
export const L2AssinaturaCurta = makeLogoComp(l2State);
export const L4SimboloLogotipo = makeLogoComp((f) => l4State(f));

// ---------------- Símbolo ----------------

type SymbolProps = {theme: Theme; background: boolean; size: number};

const SymbolSvg: React.FC<{
  size: number; compW: number; compH: number; children: React.ReactNode;
}> = ({size, compW, compH, children}) => (
  <svg width={compW} height={compH} viewBox={`0 0 ${compW} ${compH}`}>
    <g transform={`translate(${(compW - size) / 2} ${(compH - size) / 2}) scale(${size / 512})`}>{children}</g>
  </svg>
);

/** L3 · Símbolo: o mosaico aparece, o "s" desenha-se em traço e o ponto lima cai no sítio. */
export const L3Simbolo: React.FC<SymbolProps> = ({theme, background, size}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const tile = p(f, 0, 8);
  const trace = p(f, 6, 18);
  const fill = p(f, 18, 8);
  const strokeOut = 1 - p(f, 24, 6);
  const drop = p(f, 24, 7, EASE_IN);
  const snap = p(f, 31, 5);
  const dotScale = f < 31 ? 1 : lerp(1.14, 1, snap);
  const D = SYMBOL_DOT;
  const cx = D.x + D.w / 2, cy = D.y + D.h / 2;
  return (
    <AbsoluteFill style={{backgroundColor: background ? COLORS[theme].bg : 'transparent'}}>
      <SymbolSvg size={size} compW={width} compH={height}>
        <g opacity={tile} transform={`translate(256 256) scale(${lerp(0.92, 1, tile)}) translate(-256 -256)`}>
          <rect width={512} height={512} rx={115.2} fill={COLORS.inverse} />
          <path d={SYMBOL_S_PATH} fill="#FFFFFF" fillOpacity={fill} stroke="#FFFFFF" strokeOpacity={trace > 0 ? strokeOut : 0}
            strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - trace} />
          <rect x={D.x} y={D.y} width={D.w} height={D.h} rx={D.rx} fill={COLORS.accent}
            opacity={drop > 0 ? 1 : 0}
            transform={`translate(0 ${(1 - drop) * -150}) translate(${cx} ${cy}) scale(${dotScale}) translate(${-cx} ${-cy})`} />
        </g>
      </SymbolSvg>
    </AbsoluteFill>
  );
};

/** L5 · Loop de espera: o ponto lima pulsa devagar ao lado do "s". Loop perfeito de 2 s. */
export const L5Loop: React.FC<SymbolProps> = ({theme, background, size}) => {
  const f = useCurrentFrame();
  const {width, height, durationInFrames} = useVideoConfig();
  const w = (1 - Math.cos((2 * Math.PI * f) / durationInFrames)) / 2; // 0→1→0
  const k = 1 + 0.08 * w;
  const D = SYMBOL_DOT;
  const cx = D.x + D.w / 2, cy = D.y + D.h / 2;
  return (
    <AbsoluteFill style={{backgroundColor: background ? COLORS[theme].bg : 'transparent'}}>
      <SymbolSvg size={size} compW={width} compH={height}>
        <path d={SYMBOL_S_PATH} fill={COLORS[theme].ink} />
        <rect x={D.x} y={D.y} width={D.w} height={D.h} rx={D.rx} fill={COLORS.accent} opacity={1 - 0.35 * w}
          transform={`translate(${cx} ${cy}) scale(${k}) translate(${-cx} ${-cy})`} />
      </SymbolSvg>
    </AbsoluteFill>
  );
};

/** L6 · Marca de água: símbolo mono a 40%, entra e sai em 300 ms. */
export const L6MarcaDeAgua: React.FC<{cor: 'branco' | 'preto'}> = ({cor}) => {
  const f = useCurrentFrame();
  const {width, height, durationInFrames} = useVideoConfig();
  const o = 0.4 * p(f, 0, 9) * (1 - p(f, durationInFrames - 9, 9));
  const fill = cor === 'branco' ? '#FFFFFF' : '#121212';
  const D = SYMBOL_DOT;
  return (
    <AbsoluteFill>
      <SymbolSvg size={width * 0.9} compW={width} compH={height}>
        <g opacity={o}>
          <path d={SYMBOL_S_PATH} fill={fill} />
          <rect x={D.x} y={D.y} width={D.w} height={D.h} rx={D.rx} fill={fill} />
        </g>
      </SymbolSvg>
    </AbsoluteFill>
  );
};
