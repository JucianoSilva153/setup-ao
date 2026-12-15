import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Theme, lerp, p} from '../brand';
import {Logo, restingLogo} from '../logo/Logo';
import {SYMBOL_DOT, SYMBOL_S_PATH} from '../logo/Logo';
import {ACCENT, Icon, LimeTag, MONO, SANS, cardStyle, fmt, kz, themeOf} from '../video/ui';
import type {Proveniencia} from '../video/pecas';

// ---------- Foto: ficheiro em public/fotos/ ou imagem de exemplo ----------
export const Foto: React.FC<{foto?: string; style?: React.CSSProperties}> = ({foto, style}) =>
  foto ? (
    <Img src={staticFile(`fotos/${foto}`)} style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block', ...style}} />
  ) : (
    // Imagem de exemplo (sem foto real): secretária, monitor e candeeiro desenhados em blocos
    <div style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: 'linear-gradient(160deg,#3d4650 0%,#23282d 55%,#16191c 100%)', ...style}}>
      <div style={{position: 'absolute', left: '12%', right: '12%', top: '58%', height: '7%', background: '#6b5440', borderRadius: 6}} />
      <div style={{position: 'absolute', left: '26%', width: '48%', top: '22%', height: '30%', background: '#101215', border: '10px solid #2a2e33', borderRadius: 10}} />
      <div style={{position: 'absolute', left: '29%', width: '42%', top: '26%', height: '22%', background: 'linear-gradient(120deg,#2b4a63,#1c2b3a)', borderRadius: 4}} />
      <div style={{position: 'absolute', left: '47%', width: '6%', top: '52%', height: '6%', background: '#2a2e33'}} />
      <div style={{position: 'absolute', left: '34%', width: '24%', top: '54%', height: '3%', background: '#2f3338', borderRadius: 4}} />
      <div style={{position: 'absolute', left: '78%', width: '2%', top: '30%', height: '28%', background: '#3a3f45'}} />
      <div style={{position: 'absolute', left: '74%', width: '10%', top: '26%', height: '6%', background: '#d9cfa8', borderRadius: '50% 50% 8px 8px', opacity: 0.9}} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 78% 30%, rgba(255,240,200,0.18), transparent 45%)'}} />
    </div>
  );

const Simbolo: React.FC<{size: number; tile?: boolean; ink?: string}> = ({size, tile = true, ink = '#FFFFFF'}) => (
  <svg width={size} height={size} viewBox="0 0 512 512" style={{display: 'block'}}>
    {tile && <rect width={512} height={512} rx={115.2} fill="#121212" />}
    <path d={SYMBOL_S_PATH} fill={ink} />
    <rect x={SYMBOL_DOT.x} y={SYMBOL_DOT.y} width={SYMBOL_DOT.w} height={SYMBOL_DOT.h} rx={SYMBOL_DOT.rx} fill={ACCENT} />
  </svg>
);

const LogoParado: React.FC<{tema: Theme; width: number}> = ({tema, width}) => {
  const h = (width / 462.68) * 88;
  return (
    <div style={{width, height: h, position: 'relative'}}>
      <Logo state={restingLogo()} theme={tema} background={false} width={width} compWidth={width} compHeight={h} />
    </div>
  );
};

// =====================================================================
// S1 · Capa de vídeo (thumbnail)
// =====================================================================
export type CapaProps = {titulo: string; preco: number; foto?: string};
export const S1Capa: React.FC<CapaProps> = ({titulo, preco, foto}) => {
  const {width, height} = useVideoConfig();
  const v = height > width;
  const k = width / (v ? 1080 : 1280);
  return (
    <AbsoluteFill style={{background: '#0E0E0D'}}>
      <Foto foto={foto} />
      <AbsoluteFill style={{background: v ? 'linear-gradient(180deg, rgba(14,14,13,0) 35%, rgba(14,14,13,0.92) 75%)' : 'linear-gradient(90deg, rgba(14,14,13,0.92) 0%, rgba(14,14,13,0.55) 48%, rgba(14,14,13,0) 75%)'}} />
      <div style={{position: 'absolute', top: 40 * k, left: 44 * k}}><Simbolo size={(v ? 96 : 72) * k} /></div>
      <div style={{position: 'absolute', left: (v ? 64 : 56) * k, right: v ? 160 * k : width * 0.42, bottom: (v ? 420 : 60) * k, fontFamily: SANS}}>
        <div style={{fontSize: (v ? 104 : 84) * k, fontWeight: 700, color: '#F2F2EE', letterSpacing: '-0.035em', lineHeight: 1.0}}>{titulo}</div>
        <div style={{marginTop: 26 * k}}><LimeTag text={kz(preco)} size={(v ? 56 : 46) * k} t={1} /></div>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// S2 · Story "setup da semana"
// =====================================================================
export type StoryProps = {tema: Theme; parado?: boolean; foto?: string; nome: string; utilizador: string; cidade: string;
  pecas: {peca: string; preco: number; proveniencia: Proveniencia}[]; total: number};
export const S2Story: React.FC<StoryProps> = ({tema, parado, foto, nome, utilizador, cidade, pecas, total}) => {
  const fr = useCurrentFrame();
  const f = parado ? 999 : fr;
  const pal = themeOf(tema);
  const ph = p(f, 0, 16);
  const who = p(f, 10, 12);
  const totalAt = 26 + pecas.length * 6;
  const iniciais = nome.split(' ').map((w) => w[0]).slice(0, 2).join('');
  return (
    <AbsoluteFill style={{background: pal.bg, fontFamily: SANS}}>
      <div style={{position: 'absolute', left: 64, right: 64, top: 150, height: 860, borderRadius: 28, overflow: 'hidden', opacity: ph,
        transform: `scale(${lerp(1.04, 1, ph)})`}}>
        <Foto foto={foto} />
        <div style={{position: 'absolute', top: 28, left: 28, padding: '10px 18px', borderRadius: 10, background: 'rgba(14,14,13,0.78)', color: '#F2F2EE',
          fontFamily: MONO, fontWeight: 500, fontSize: 28, display: 'flex', alignItems: 'center', gap: 12}}>
          <div style={{width: 14, height: 14, borderRadius: 3, background: ACCENT}} />Setup da semana
        </div>
      </div>
      <div style={{position: 'absolute', left: 64, right: 64, top: 1050, display: 'flex', alignItems: 'center', gap: 20, opacity: who,
        transform: `translateY(${(1 - who) * 16}px)`}}>
        <div style={{width: 76, height: 76, borderRadius: 38, background: pal.avatar[0], display: 'grid', placeItems: 'center', fontSize: 30, fontWeight: 600, color: pal.ink}}>{iniciais}</div>
        <div>
          <div style={{fontSize: 40, fontWeight: 700, color: pal.ink, letterSpacing: '-0.02em'}}>{nome}</div>
          <div style={{display: 'flex', gap: 10, alignItems: 'center', fontFamily: MONO, fontSize: 24, color: pal.muted}}>@{utilizador} · <Icon name="local" size={22} color={pal.muted} />
            <span style={{fontFamily: SANS, fontSize: 26}}>{cidade}</span></div>
        </div>
      </div>
      <div style={{position: 'absolute', left: 64, right: 64, top: 1170, ...cardStyle(pal, 20), padding: '14px 28px 22px'}}>
        {pecas.map((x, i) => {
          const t = p(f, 22 + i * 6, 10);
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', gap: 16, padding: '14px 0', borderBottom: `1.5px solid ${pal.line}`, opacity: t,
              transform: `translateX(${(1 - t) * -12}px)`}}>
              <Icon name={x.proveniencia} size={28} color={pal.muted} />
              <div style={{flex: 1, fontSize: 32, color: pal.ink}}>{x.peca}</div>
              <div style={{fontFamily: MONO, fontSize: 30, color: pal.ink}}>{kz(x.preco)}</div>
            </div>
          );
        })}
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, opacity: p(f, totalAt, 6)}}>
          <div style={{fontSize: 34, fontWeight: 700, color: pal.ink}}>Total</div>
          <LimeTag text={kz(total)} size={40} t={p(f, totalAt, 22)} />
        </div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 120, display: 'flex', justifyContent: 'center', opacity: p(f, totalAt + 14, 10)}}>
        <LogoParado tema={tema} width={300} />
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// S3 · Carrossel "quanto custa" (1 frame = 1 slide, 1080×1350)
// =====================================================================
export type CarrosselProps = {tema: Theme; foto?: string; titulo: string; autor: string; url: string; cambio: string;
  pecas: {peca: string; categoria: string; preco: number; proveniencia: Proveniencia; origem: string; original?: string}[]};
export const S3Carrossel: React.FC<CarrosselProps> = ({tema, foto, titulo, autor, url, cambio, pecas}) => {
  const i = useCurrentFrame();
  const pal = themeOf(tema);
  const n = pecas.length + 3;
  const total = pecas.reduce((s, x) => s + x.preco, 0);
  const num = (k: number) => `${String(k + 1).padStart(2, '0')}/${String(n).padStart(2, '0')}`;
  const header = (
    <div style={{position: 'absolute', top: 64, left: 72, right: 72, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
      <LogoParado tema={tema} width={210} />
      <div style={{fontFamily: MONO, fontSize: 28, color: pal.muted}}>{num(i)}</div>
    </div>
  );
  let body: React.ReactNode;
  if (i === 0) {
    body = (
      <>
        <div style={{position: 'absolute', top: 160, left: 72, right: 72, height: 640, borderRadius: 24, overflow: 'hidden'}}><Foto foto={foto} /></div>
        <div style={{position: 'absolute', left: 72, right: 72, top: 850}}>
          <div style={{fontSize: 84, fontWeight: 700, color: pal.ink, letterSpacing: '-0.035em', lineHeight: 1.02}}>{titulo}</div>
          <div style={{marginTop: 36, display: 'flex', alignItems: 'center', gap: 16, fontFamily: MONO, fontSize: 30, color: pal.muted}}>
            @{autor} · {pecas.length} peças · desliza <span style={{display: 'inline-block', transform: 'rotate(-90deg)'}}><Icon name="expandir" size={30} color={pal.muted} /></span>
          </div>
        </div>
      </>
    );
  } else if (i <= pecas.length) {
    const x = pecas[i - 1];
    body = (
      <div style={{position: 'absolute', left: 72, right: 72, top: 160, bottom: 80, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
        <div style={{fontFamily: MONO, fontSize: 32, color: pal.muted}}>{x.categoria}</div>
        <div style={{fontSize: 96, fontWeight: 700, color: pal.ink, letterSpacing: '-0.035em', lineHeight: 1.02, marginTop: 16}}>{x.peca}</div>
        <div style={{display: 'flex', alignItems: 'center', gap: 14, marginTop: 40, fontSize: 36, color: pal.muted}}>
          <Icon name={x.proveniencia} size={38} color={pal.muted} />{x.origem}
        </div>
        <div style={{marginTop: 70, display: 'flex'}}><LimeTag text={kz(x.preco)} size={72} t={1} /></div>
        {x.original && <div style={{fontFamily: MONO, fontSize: 32, color: pal.muted, marginTop: 24}}>{x.original}</div>}
      </div>
    );
  } else if (i === pecas.length + 1) {
    body = (
      <div style={{position: 'absolute', left: 72, right: 72, top: 160, bottom: 80, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
        <div style={{fontSize: 44, fontWeight: 600, color: pal.muted}}>Total do setup</div>
        <div style={{marginTop: 36, display: 'flex'}}><LimeTag text={kz(total)} size={92} t={1} /></div>
        <div style={{marginTop: 60, ...cardStyle(pal, 20), padding: '10px 30px'}}>
          {pecas.map((x, k) => (
            <div key={k} style={{display: 'flex', justifyContent: 'space-between', padding: '12px 0', fontSize: 30, color: pal.ink,
              borderBottom: k < pecas.length - 1 ? `1.5px solid ${pal.line}` : 'none'}}>
              <span>{x.peca}</span><span style={{fontFamily: MONO}}>{fmt(x.preco)}</span>
            </div>
          ))}
        </div>
        <div style={{fontFamily: MONO, fontSize: 26, color: pal.muted, marginTop: 24}}>{cambio}</div>
      </div>
    );
  } else {
    body = (
      <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 48}}>
        <LogoParado tema={tema} width={620} />
        <div style={{fontSize: 44, color: pal.muted}}>Vê o setup completo em</div>
        <div style={{fontFamily: MONO, fontWeight: 600, fontSize: 44, color: pal.ink, padding: '18px 30px', background: pal.sunken, border: `1.5px solid ${pal.line}`, borderRadius: 14}}>{url}</div>
        <div style={{display: 'flex', gap: 20, alignItems: 'center', fontSize: 32, color: pal.muted}}>
          <Icon name="guardar" size={34} color={pal.muted} /> Guarda para mais tarde
        </div>
      </div>
    );
  }
  return (
    <AbsoluteFill style={{background: pal.bg, fontFamily: SANS}}>
      {body}
      {i !== n - 1 && header}
    </AbsoluteFill>
  );
};

// =====================================================================
// S4 · Avatar e capas de perfil
// =====================================================================
export const S4Avatar: React.FC = () => {
  const {width} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#121212', alignItems: 'center', justifyContent: 'center'}}>
      <Simbolo size={width * 0.92} tile={false} />
    </AbsoluteFill>
  );
};
/** Capa de perfil. seguro = área que todas as plataformas mostram (fração da largura e altura). */
export const S4CapaPerfil: React.FC<{tema: Theme; frase: string; seguro: {w: number; h: number}}> = ({tema, frase, seguro}) => {
  const {width, height} = useVideoConfig();
  const pal = themeOf(tema);
  const sw = width * seguro.w, sh = height * seguro.h;
  const logoW = Math.min(sw * 0.5, sh * 2.2);
  const tags = ['385 000 Kz', 'v2 · novo', '210 000 Kz'];
  return (
    <AbsoluteFill style={{background: pal.bg, fontFamily: SANS, alignItems: 'center', justifyContent: 'center'}}>
      <svg width={width} height={height} style={{position: 'absolute', opacity: tema === 'escuro' ? 0.5 : 0.8}}>
        <defs><pattern id="g" width={height / 6} height={height / 6} patternUnits="userSpaceOnUse">
          <path d={`M ${height / 6} 0 L 0 0 0 ${height / 6}`} fill="none" stroke={pal.line} strokeWidth={1.5} /></pattern></defs>
        <rect width={width} height={height} fill="url(#g)" />
      </svg>
      <div style={{position: 'relative', width: sw, height: sh, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sh * 0.2}}>
        <div>
          <LogoParado tema={tema} width={logoW} />
          <div style={{fontSize: logoW * 0.062, color: pal.muted, marginTop: logoW * 0.05, whiteSpace: 'nowrap'}}>{frase}</div>
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: sh * 0.07, alignItems: 'flex-end'}}>
          {tags.map((t, i) => <LimeTag key={i} text={t} size={logoW * 0.055} t={1} />)}
        </div>
      </div>
    </AbsoluteFill>
  );
};
