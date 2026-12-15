import React from 'react';
import {AbsoluteFill, interpolate, interpolateColors, useCurrentFrame, useVideoConfig} from 'remotion';
import QRCode from 'qrcode';
import {COLORS, EASE, Theme, lerp, p} from '../brand';
import {Logo} from '../logo/Logo';
import {l1State} from '../logo/animations';
import {ACCENT, EASE_IN, Icon, LimeTag, MONO, SANS, cardStyle, fmt, inOut, kz, themeOf, useSafe} from './ui';

const vis = (inn: number, out: number) => inn * (1 - out);

// =====================================================================
// V1 · Intro
// =====================================================================
export type IntroProps = {tema: Theme; titulo: string; subtitulo: string};
export const V1Intro: React.FC<IntroProps> = ({tema, titulo, subtitulo}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const S = useSafe();
  const pal = themeOf(tema);
  const lift = p(f, 46, 16);
  const tT = p(f, 52, 14);
  const sT = p(f, 58, 14);
  const logoW = S.vertical ? 560 : 520;
  return (
    <AbsoluteFill style={{background: pal.bg}}>
      <AbsoluteFill style={{transform: `translateY(${lerp(0, S.vertical ? -150 : -120, lift)}px) scale(${lerp(1, 0.78, lift)})`}}>
        <Logo state={l1State(f)} theme={tema} background={false} width={logoW} compWidth={width} compHeight={height} />
      </AbsoluteFill>
      <div style={{position: 'absolute', left: S.left, right: S.vertical ? S.left : S.right, top: height / 2 + (S.vertical ? 10 : 0), textAlign: 'center', fontFamily: SANS}}>
        <div style={{fontSize: S.vertical ? 76 : 80, fontWeight: 700, color: pal.ink, letterSpacing: '-0.025em', lineHeight: 1.05,
          opacity: tT, transform: `translateY(${(1 - tT) * 30}px)`}}>{titulo}</div>
        <div style={{fontSize: S.vertical ? 36 : 34, color: pal.muted, marginTop: 22, opacity: sT, transform: `translateY(${(1 - sT) * 20}px)`}}>{subtitulo}</div>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// V2 · Outro / chamada final
// =====================================================================
const QR: React.FC<{text: string; size: number; color: string; bg: string}> = ({text, size, color, bg}) => {
  const qr = QRCode.create(text, {errorCorrectionLevel: 'M'});
  const n = qr.modules.size;
  const cells: React.ReactNode[] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.modules.get(x, y)) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} />);
  return (
    <svg width={size} height={size} viewBox={`-2 -2 ${n + 4} ${n + 4}`} style={{background: bg, borderRadius: 14, display: 'block'}}>
      <g fill={color}>{cells}</g>
    </svg>
  );
};

export type OutroProps = {tema: Theme; chamada: string; url: string; mostrarQr: boolean};
export const V2Outro: React.FC<OutroProps> = ({tema, chamada, url, mostrarQr}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const S = useSafe();
  const pal = themeOf(tema);
  const lift = p(f, 40, 16);
  const cT = p(f, 46, 14);
  const uT = p(f, 52, 14);
  const qT = p(f, 60, 14);
  const square = width === height;
  const up = S.vertical ? -260 : square ? -230 : -170;
  return (
    <AbsoluteFill style={{background: pal.bg}}>
      <AbsoluteFill style={{transform: `translateY(${lerp(0, up, lift)}px) scale(${lerp(1, 0.8, lift)})`}}>
        <Logo state={l1State(f)} theme={tema} background={false} width={S.vertical ? 600 : 560} compWidth={width} compHeight={height} />
      </AbsoluteFill>
      <div style={{position: 'absolute', left: 0, right: 0, top: height / 2 + up * 0.35, display: 'flex', flexDirection: S.vertical || square ? 'column' : 'row',
        alignItems: 'center', justifyContent: 'center', gap: 40, fontFamily: SANS}}>
        <div style={{display: 'flex', flexDirection: 'column', alignItems: S.vertical || square ? 'center' : 'flex-start', gap: 16}}>
          <div style={{fontSize: 34, color: pal.muted, opacity: cT, transform: `translateY(${(1 - cT) * 16}px)`}}>{chamada}</div>
          <div style={{fontFamily: MONO, fontWeight: 600, fontSize: 40, color: pal.ink, padding: '14px 24px', background: pal.sunken,
            border: `1.5px solid ${pal.line}`, borderRadius: 12, opacity: uT, transform: `translateY(${(1 - uT) * 16}px)`}}>{url}</div>
        </div>
        {mostrarQr && (
          <div style={{opacity: qT, transform: `scale(${lerp(0.92, 1, qT)})`}}>
            <QR text={`https://${url}`} size={S.vertical ? 300 : 220} color="#121212" bg="#FFFFFF" />
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// V9 · Título de capítulo (ecrã cheio ou faixa com alfa)
// =====================================================================
export type CapituloProps = {tema: Theme; numero: string; titulo: string; faixa: boolean};
export const V9Capitulo: React.FC<CapituloProps> = ({tema, numero, titulo, faixa}) => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const S = useSafe();
  const pal = themeOf(tema);
  const {inn, out} = inOut(f, durationInFrames, 0, 12, 10);
  const nT = p(f, 0, 10);
  const tT = p(f, 5, 14);
  const dot = p(f, 14, 8);
  const content = (
    <div style={{fontFamily: SANS, opacity: 1 - out}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 14, fontFamily: MONO, fontWeight: 500, fontSize: 40, color: pal.muted, opacity: nT}}>
        {numero}
        <div style={{width: 16, height: 16, borderRadius: 3, background: ACCENT, transform: `scale(${dot})`}} />
      </div>
      <div style={{fontSize: S.vertical ? 88 : 104, fontWeight: 700, color: pal.ink, letterSpacing: '-0.03em', lineHeight: 1.02, marginTop: 14,
        opacity: tT, transform: `translateY(${(1 - tT) * 34}px)`, maxWidth: S.w - S.left - S.right}}>{titulo}</div>
    </div>
  );
  if (!faixa)
    return <AbsoluteFill style={{background: pal.bg, justifyContent: 'center', paddingLeft: S.left, paddingRight: S.right}}>{content}</AbsoluteFill>;
  return (
    <AbsoluteFill style={{justifyContent: 'center'}}>
      <div style={{background: tema === 'escuro' ? 'rgba(14,14,13,0.84)' : 'rgba(250,250,248,0.9)', padding: `48px ${S.right}px 52px ${S.left}px`,
        clipPath: `inset(0 ${(1 - inn) * 100}% 0 0)`, opacity: 1 - out}}>{content}</div>
    </AbsoluteFill>
  );
};

// =====================================================================
// V3 · Lower third de pessoa
// =====================================================================
export type PessoaProps = {tema: Theme; nome: string; utilizador: string; cidade?: string};
export const V3LowerThird: React.FC<PessoaProps> = ({tema, nome, utilizador, cidade}) => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const S = useSafe();
  const pal = themeOf(tema);
  const {inn, out} = inOut(f, durationInFrames, 0, 14, 10);
  const tx = p(f, 6, 14);
  const iniciais = nome.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: S.left, bottom: S.bottom, display: 'flex', alignItems: 'center', gap: 22, padding: '20px 32px 20px 20px',
        ...cardStyle(pal, 18), clipPath: `inset(0 ${(1 - inn) * 100}% 0 0 round 18px)`, opacity: 1 - out, transform: `translateY(${out * 16}px)`, fontFamily: SANS}}>
        <div style={{width: 76, height: 76, borderRadius: 38, background: pal.avatar[0], color: pal.ink, display: 'grid', placeItems: 'center',
          fontWeight: 600, fontSize: 30, flex: 'none'}}>{iniciais}</div>
        <div style={{opacity: tx, transform: `translateX(${(1 - tx) * -14}px)`}}>
          <div style={{fontSize: 38, fontWeight: 600, color: pal.ink, letterSpacing: '-0.015em', lineHeight: 1.15}}>{nome}</div>
          <div style={{display: 'flex', alignItems: 'center', gap: 10, marginTop: 4, fontFamily: MONO, fontSize: 24, color: pal.muted}}>
            @{utilizador}
            {cidade && (<><span>·</span><Icon name="local" size={22} color={pal.muted} /><span style={{fontFamily: SANS, fontSize: 25}}>{cidade}</span></>)}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// V4 · Cartão de peça
// =====================================================================
export type Proveniencia = 'loja' | 'importado' | 'segunda-mao' | 'local';
export type PecaProps = {tema: Theme; peca: string; categoria: string; proveniencia: Proveniencia; origem: string; preco: number; precoOriginal?: string};
export const V4CartaoPeca: React.FC<PecaProps> = ({tema, peca, categoria, proveniencia, origem, preco, precoOriginal}) => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const S = useSafe();
  const pal = themeOf(tema);
  const {inn, out} = inOut(f, durationInFrames, 0, 12, 10);
  const a = p(f, 4, 12), b = p(f, 8, 12);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: S.left, bottom: S.bottom, width: S.vertical ? S.w - S.left - S.right : 660, padding: '26px 30px 28px',
        ...cardStyle(pal, 18), opacity: inn * (1 - out), transform: `translateY(${(1 - inn) * 24 + out * 16}px)`, fontFamily: SANS}}>
        <div style={{fontFamily: MONO, fontSize: 22, color: pal.muted, opacity: a}}>{categoria}</div>
        <div style={{fontSize: 42, fontWeight: 600, color: pal.ink, letterSpacing: '-0.02em', lineHeight: 1.12, marginTop: 6, opacity: a,
          transform: `translateY(${(1 - a) * 10}px)`}}>{peca}</div>
        <div style={{display: 'flex', alignItems: 'center', gap: 10, marginTop: 14, fontSize: 25, color: pal.muted, opacity: b}}>
          <Icon name={proveniencia} size={26} color={pal.muted} />{origem}
        </div>
        <div style={{display: 'flex', alignItems: 'center', gap: 16, marginTop: 22}}>
          <LimeTag text={kz(preco)} size={34} t={p(f, 16, 22)} />
          {precoOriginal && <div style={{fontFamily: MONO, fontSize: 24, color: pal.muted, opacity: p(f, 30, 10)}}>{precoOriginal}</div>}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// V5 · Recibo do setup
// =====================================================================
export type Linha = {peca: string; preco: number};
export type ReciboProps = {tema: Theme; titulo: string; autor: string; linhas: Linha[]; cambio: string};
export const V5Recibo: React.FC<ReciboProps> = ({tema, titulo, autor, linhas, cambio}) => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const S = useSafe();
  const pal = themeOf(tema);
  const {inn, out} = inOut(f, durationInFrames, 0, 12, 10);
  const step = 7, first = 14;
  const totalAt = first + linhas.length * step + 6;
  const total = linhas.reduce((s, l) => s + l.preco, 0);
  const width = S.vertical ? S.w - S.left - S.right + 96 : 680;
  const row: React.CSSProperties = {display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 24};
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', right: S.vertical ? undefined : S.right, left: S.vertical ? S.left : undefined, top: S.vertical ? S.top : S.top + 20,
        width, padding: '30px 34px 32px', ...cardStyle(pal, 18), fontFamily: SANS, opacity: inn * (1 - out),
        transform: `translateY(${(1 - inn) * 24 + out * 16}px)`}}>
        <div style={{...row}}>
          <div style={{fontSize: 34, fontWeight: 700, color: pal.ink, letterSpacing: '-0.02em'}}>{titulo}</div>
          <div style={{fontFamily: MONO, fontSize: 22, color: pal.muted}}>@{autor}</div>
        </div>
        <div style={{borderTop: `1.5px dashed ${pal.line}`, margin: '20px 0 8px'}} />
        {linhas.map((l, i) => {
          const t = p(f, first + i * step, 9);
          const n = Math.round(l.preco * p(f, first + i * step, 12));
          return (
            <div key={i} style={{...row, padding: '9px 0', opacity: t, transform: `translateY(${(1 - t) * -8}px)`}}>
              <div style={{fontSize: 27, color: pal.ink}}>{l.peca}</div>
              <div style={{fontFamily: MONO, fontSize: 26, color: pal.ink, whiteSpace: 'nowrap'}}>{kz(n)}</div>
            </div>
          );
        })}
        <div style={{borderTop: `1.5px dashed ${pal.line}`, margin: '12px 0 18px', opacity: p(f, totalAt - 4, 6)}} />
        <div style={{...row, alignItems: 'center', opacity: p(f, totalAt, 6)}}>
          <div style={{fontSize: 30, fontWeight: 700, color: pal.ink}}>Total</div>
          <LimeTag text={kz(total)} size={32} t={p(f, totalAt, 22)} />
        </div>
        <div style={{fontFamily: MONO, fontSize: 20, color: pal.muted, marginTop: 16, opacity: p(f, totalAt + 14, 10)}}>{cambio}</div>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// V6 · Contador de preço
// =====================================================================
export type ContadorProps = {tema: Theme; valor: number; original?: string; legenda?: string};
export const V6Contador: React.FC<ContadorProps> = ({tema, valor, original, legenda}) => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const S = useSafe();
  const pal = themeOf(tema);
  const {inn, out} = inOut(f, durationInFrames, 0, 10, 10);
  const count = p(f, 0, 36);
  const tag = p(f, 38, 14);
  const n = Math.round(valor * count);
  const txt = `${fmt(n)} Kz`;
  const size = S.vertical ? 104 : 120;
  const w = `${fmt(valor)} Kz`.length * size * 0.6 + size * 0.9;
  const h = size * 1.45;
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: S.vertical ? 'flex-start' : 'center', paddingTop: S.vertical ? S.h * 0.38 : 0}}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, opacity: inn * (1 - out), fontFamily: SANS}}>
        {original && <div style={{fontFamily: MONO, fontSize: 32, color: pal.muted, opacity: p(f, 4, 10)}}>{original}</div>}
        <div style={{position: 'relative', width: w, height: h, display: 'grid', placeItems: 'center'}}>
          <div style={{position: 'absolute', left: (w * (1 - tag)) / 2, right: (w * (1 - tag)) / 2, top: 0, bottom: 0, background: ACCENT,
            borderRadius: h * 0.2, opacity: tag > 0 ? 1 : 0}} />
          <div style={{position: 'relative', fontFamily: MONO, fontWeight: 600, fontSize: size, letterSpacing: '-0.02em',
            color: interpolateColors(tag, [0, 0.4], [pal.ink, COLORS.onAccent])}}>{txt}</div>
        </div>
        {legenda && <div style={{fontSize: 34, color: pal.ink, opacity: p(f, 48, 10), transform: `translateY(${(1 - p(f, 48, 10)) * 10}px)`}}>{legenda}</div>}
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// V7 · Etiqueta de versão "v2 · novo"
// =====================================================================
export type VersaoProps = {tema: Theme; versao: string; rotulo: string; data: string};
export const V7Versao: React.FC<VersaoProps> = ({tema, versao, rotulo, data}) => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const S = useSafe();
  const pal = themeOf(tema);
  const {inn, out} = inOut(f, durationInFrames, 0, 12, 10);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: S.top, right: S.vertical ? S.left : S.right, display: 'flex', alignItems: 'center', gap: 16, padding: '14px 18px 14px 16px',
        ...cardStyle(pal, 16), opacity: inn * (1 - out), transform: `translateY(${(1 - inn) * -16}px)`, fontFamily: SANS}}>
        <div style={{width: 52, height: 52, borderRadius: 26, border: `3px solid ${ACCENT}`, display: 'grid', placeItems: 'center',
          transform: `rotate(${lerp(-90, 0, p(f, 0, 16))}deg)`}}>
          <Icon name="versao" size={26} color={pal.ink} />
        </div>
        <div style={{fontFamily: MONO, fontWeight: 600, fontSize: 34, color: pal.ink}}>{versao}</div>
        <LimeTag text={rotulo} size={26} t={p(f, 8, 20)} />
        <div style={{fontFamily: MONO, fontSize: 22, color: pal.muted, opacity: p(f, 22, 10)}}>{data}</div>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// V8 · Marcador de peça na foto
// =====================================================================
export type MarcadorProps = {tema: Theme; x: number; y: number; nome: string; preco: number; lado: 'direita' | 'esquerda'};
export const V8Marcador: React.FC<MarcadorProps> = ({tema, x, y, nome, preco, lado}) => {
  const f = useCurrentFrame();
  const {width, height, durationInFrames} = useVideoConfig();
  const pal = themeOf(tema);
  const {out} = inOut(f, durationInFrames, 0, 10, 10);
  const pop = p(f, 0, 6);
  const ring = p(f, 6, 18);
  const line = p(f, 12, 10);
  const card = p(f, 20, 12);
  const X = x * width, Y = y * height, L = 110, dir = lado === 'direita' ? 1 : -1;
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <svg width={width} height={height} style={{position: 'absolute'}}>
        <rect x={X - 13 - ring * 26} y={Y - 13 - ring * 26} width={26 + ring * 52} height={26 + ring * 52} rx={6 + ring * 8}
          fill="none" stroke={ACCENT} strokeWidth={3} opacity={ring > 0 ? 1 - ring : 0} />
        <line x1={X + dir * 16} y1={Y} x2={X + dir * (16 + L * line)} y2={Y} stroke="#F2F2EE" strokeWidth={3} strokeLinecap="round" />
        <rect x={X - 13 * pop} y={Y - 13 * pop} width={26 * pop} height={26 * pop} rx={5} fill={ACCENT} stroke="#121212" strokeWidth={2.5} />
      </svg>
      <div style={{position: 'absolute', top: Y, [dir > 0 ? 'left' : 'right']: dir > 0 ? X + 16 + L + 8 : width - X + 16 + L + 8,
        transform: `translateY(-50%) translateX(${(1 - card) * -dir * 12}px)`, opacity: card, ...cardStyle(pal, 14), padding: '12px 18px',
        fontFamily: SANS, display: 'flex', flexDirection: 'column', gap: 4}}>
        <div style={{fontSize: 28, fontWeight: 600, color: pal.ink, whiteSpace: 'nowrap'}}>{nome}</div>
        <div style={{fontFamily: MONO, fontSize: 24, fontWeight: 600, color: pal.accentText}}>{kz(preco)}</div>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// V10 · Transições (corte no frame do meio)
// =====================================================================
export type TransicaoProps = {tipo: 'varrimento' | 'ponto' | 'deslize'};
export const V10Transicao: React.FC<TransicaoProps> = ({tipo}) => {
  const f = useCurrentFrame();
  const {width, height, durationInFrames: D} = useVideoConfig();
  const mid = D / 2;
  const ink = '#121212';
  if (tipo === 'ponto') {
    const diag = Math.hypot(width, height) * 1.05;
    const pop = p(f, 0, 4);
    const grow = p(f, 4, mid - 4);
    const shrink = p(f, mid, mid, EASE_IN);
    const s = f < mid ? lerp(40 * pop, diag, grow) : lerp(diag, 0, shrink);
    const color = interpolateColors(grow, [0, 0.35], [ACCENT, ink]);
    return (
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
        <div style={{width: s, height: s, background: color, borderRadius: Math.min(s * 0.18, 60)}} />
      </AbsoluteFill>
    );
  }
  const enter = p(f, 0, mid);
  const exit = p(f, mid, mid, EASE_IN);
  const fromRight = tipo === 'deslize';
  const x = fromRight ? (f < mid ? lerp(width, 0, enter) : lerp(0, -width, exit)) : f < mid ? lerp(-width - 20, 0, enter) : lerp(0, width + 20, exit);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: 0, bottom: 0, left: x, width, background: ink}}>
        {!fromRight && <div style={{position: 'absolute', top: 0, bottom: 0, right: -20, width: 20, background: ACCENT}} />}
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// V11 · Legendas (a partir de um SRT)
// =====================================================================
type Cue = {start: number; end: number; text: string};
const toSec = (t: string) => {
  const [h, m, s] = t.replace(',', '.').split(':');
  return +h * 3600 + +m * 60 + +s;
};
export const parseSrt = (srt: string): Cue[] =>
  srt.trim().replace(/\r/g, '').split(/\n\n+/).map((b) => {
    const lines = b.split('\n');
    const i = lines.findIndex((l) => l.includes('-->'));
    const [a, z] = lines[i].split('-->').map((s) => toSec(s.trim()));
    return {start: a, end: z, text: lines.slice(i + 1).join(' ')};
  });
/** Junta "1 250 000 Kz" numa só palavra para não partir números. */
const words = (t: string) => {
  const raw = t.split(/\s+/);
  const out: string[] = [];
  for (const w of raw) {
    const prev = out[out.length - 1];
    if (prev && /\d$/.test(prev) && (/^\d{3}[.,]?$/.test(w) || /^(Kz|AOA|USD|EUR)\b/.test(w))) out[out.length - 1] = prev + ' ' + w;
    else out.push(w);
  }
  return out;
};
export type LegendasProps = {tema: Theme; srt: string};
export const V11Legendas: React.FC<LegendasProps> = ({tema, srt}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const S = useSafe();
  const t = f / fps;
  const cue = parseSrt(srt).find((c) => t >= c.start && t < c.end);
  if (!cue) return null;
  const ws = words(cue.text);
  const active = Math.min(ws.length - 1, Math.floor(((t - cue.start) / (cue.end - cue.start)) * ws.length));
  const dark = tema === 'escuro';
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-end', paddingBottom: S.vertical ? S.h * 0.3 : 110, paddingLeft: S.left, paddingRight: S.vertical ? S.right : S.left}}>
      <div style={{background: dark ? 'rgba(18,18,18,0.8)' : 'rgba(250,250,248,0.9)', borderRadius: 14, padding: '12px 22px 14px', maxWidth: S.vertical ? 820 : 1400,
        textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: S.vertical ? 50 : 46, lineHeight: 1.3, color: dark ? '#F2F2EE' : '#121212'}}>
        {ws.map((w, i) => (
          <span key={i} style={{fontFamily: /\d/.test(w) ? MONO : SANS, paddingBottom: 2,
            boxShadow: i === active ? `inset 0 -6px 0 ${ACCENT}` : 'none', opacity: i <= active ? 1 : 0.72}}>{w}{i < ws.length - 1 ? ' ' : ''}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// V12 · Chamada "guardar / seguir"
// =====================================================================
export type ChamadaProps = {tema: Theme; antes: string; depois: string; icone: 'guardar' | 'perfil' | 'gosto' | 'inspirador'};
export const V12Chamada: React.FC<ChamadaProps> = ({tema, antes, depois, icone}) => {
  const f = useCurrentFrame();
  const {durationInFrames, width, height} = useVideoConfig();
  const S = useSafe();
  const pal = themeOf(tema);
  const {inn, out} = inOut(f, durationInFrames, 0, 12, 10);
  const press = f >= 32;
  const tap = p(f, 30, 14);
  const cursor = p(f, 14, 14);
  const plus = p(f, 34, 16);
  const square = width === height;
  const pos: React.CSSProperties = S.vertical || square
    ? {left: '50%', top: S.vertical ? S.h - S.bottom - 140 : S.h * 0.62, transform: `translateX(-50%) scale(${lerp(0.9, 1, inn) * (f >= 30 && f < 36 ? 0.96 : 1)})`}
    : {right: S.right, bottom: S.bottom, transform: `scale(${lerp(0.9, 1, inn) * (f >= 30 && f < 36 ? 0.96 : 1)})`, transformOrigin: 'right bottom'};
  return (
    <AbsoluteFill style={{opacity: inn * (1 - out)}}>
      <div style={{position: 'absolute', ...pos}}>
        <div style={{position: 'relative', display: 'flex', alignItems: 'center', gap: 14, padding: '20px 34px 20px 28px', borderRadius: 999,
          background: press ? pal.ink : pal.surface, border: `2px solid ${press ? pal.ink : '#8E8E87'}`, color: press ? pal.bg : pal.ink,
          fontFamily: SANS, fontWeight: 600, fontSize: 36, whiteSpace: 'nowrap', overflow: 'visible'}}>
          <Icon name={icone} size={34} color={press ? pal.bg : pal.ink} fill={press ? (pal.bg as string) : 'none'} />
          {press ? depois : antes}
          <div style={{position: 'absolute', right: 30, top: '50%', width: 60 + tap * 160, height: 60 + tap * 160, marginTop: -(30 + tap * 80), marginRight: -(30 + tap * 80),
            borderRadius: '50%', background: pal.ink, opacity: tap > 0 && tap < 1 ? 0.18 * (1 - tap) : 0, pointerEvents: 'none'}} />
          <div style={{position: 'absolute', right: -6, top: -62, fontFamily: MONO, fontWeight: 600, fontSize: 30, color: pal.accentText,
            opacity: plus > 0 ? 1 - p(f, 52, 10) : 0, transform: `translateY(${(1 - plus) * 20}px)`}}>+1</div>
          <div style={{position: 'absolute', right: 40 - (1 - cursor) * 120, top: 40 + (1 - cursor) * 140, width: 46, height: 46, borderRadius: '50%',
            border: '3px solid #F2F2EE', background: 'rgba(242,242,238,0.25)', opacity: cursor > 0 ? 1 - p(f, 40, 8) : 0,
            transform: `scale(${f >= 30 && f < 36 ? 0.85 : 1})`}} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// Fundo de demonstração (só para a pré-visualização das peças com alfa)
// =====================================================================
export const Demo: React.FC<{children: React.ReactNode}> = ({children}) => {
  const {width, height} = useVideoConfig();
  const f = useCurrentFrame();
  const drift = interpolate(f, [0, 300], [0, 40]);
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at ${30 + drift / 4}% 40%, #4a5560 0%, #262b30 45%, #121416 100%)`}}>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, transparent 55%, rgba(0,0,0,0.35))'}} />
      <div style={{position: 'absolute', left: width * 0.08, top: height * 0.45, width: width * 0.5, height: height * 0.1, background: '#3a3530', borderRadius: 8, opacity: 0.8}} />
      <div style={{position: 'absolute', left: width * 0.22, top: height * 0.22, width: width * 0.28, height: height * 0.2, background: '#1b1e22', border: '6px solid #2c3036', borderRadius: 10}} />
      {children}
    </AbsoluteFill>
  );
};
export {EASE};
