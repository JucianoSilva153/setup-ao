import {Easing, interpolate} from 'remotion';

// Tokens de design-setups-ao/tokens/tokens.json
export const COLORS = {
  accent: '#D4F25A',
  onAccent: '#121212',
  inverse: '#121212',
  claro: {bg: '#FAFAF8', ink: '#121212'},
  escuro: {bg: '#0E0E0D', ink: '#F2F2EE'},
};
export type Theme = 'claro' | 'escuro';

// Curva da marca: ease-out seco, sem elásticos.
export const EASE = Easing.bezier(0.2, 0, 0, 1);
export const EASE_IN = Easing.bezier(0.4, 0, 1, 1);

/** Progresso 0→1 entre start e start+dur (em frames), com a curva da marca. */
export const p = (frame: number, start: number, dur: number, easing = EASE) =>
  interpolate(frame, [start, start + dur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  });
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Geometria do logotipo (unidades do SVG original)
export const LOGO_BOX = {x: 3.9, y: -69, w: 462.68, h: 88};
export const LOGO_CENTER = {x: LOGO_BOX.x + LOGO_BOX.w / 2, y: LOGO_BOX.y + LOGO_BOX.h / 2};
// Ponto escuro de ".ao" dentro da etiqueta
export const AO_DOT = {x: 346.5, y: -14.52, w: 10.88, h: 10.88};
