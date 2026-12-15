import React from 'react';
import {Composition} from 'remotion';
import {Theme} from '../brand';
import * as V from './pecas';

// Conteúdo de exemplo (pt-AO). Para mudar: edita aqui ou passa --props='{"nome":"..."}' no render.
export const EXEMPLOS = {
  intro: {titulo: 'O setup do Edson', subtitulo: 'Quanto custa montar isto em Luanda'},
  outro: {chamada: 'Vê este setup em', url: 'setups.ao/u/edsonmateus', mostrarQr: true},
  capitulo: {numero: '01', titulo: 'A secretária'},
  pessoa: {nome: 'Edson Mateus', utilizador: 'edsonmateus', cidade: 'Luanda'},
  peca: {peca: 'Monitor LG 27GP850', categoria: 'Monitor', proveniencia: 'loja' as const, origem: 'Loja em Luanda', preco: 385000, precoOriginal: 'USD 420'},
  recibo: {titulo: 'Recibo do setup', autor: 'edsonmateus', cambio: 'Câmbio de 15/12/2026 · 1 USD = 912 Kz', linhas: [
    {peca: 'Monitor LG 27GP850', preco: 385000}, {peca: 'Secretária em umbila', preco: 210000}, {peca: 'Cadeira ergonómica (2.ª mão)', preco: 95000},
    {peca: 'Teclado Keychron K2', preco: 78000}, {peca: 'Rato Logitech MX Master 3S', preco: 92000}, {peca: 'Candeeiro LED', preco: 24500}]},
  contador: {valor: 884500, original: 'USD 970 · 1 USD = 912 Kz', legenda: 'Total do setup em Luanda'},
  versao: {versao: 'v2', rotulo: 'novo', data: '15/12/2026'},
  marcador: {x: 0.36, y: 0.32, nome: 'Monitor LG 27GP850', preco: 385000, lado: 'direita' as const},
  srt: `1
00:00:00,000 --> 00:00:02,400
Este setup custou 884 500 Kz

2
00:00:02,400 --> 00:00:04,800
O monitor veio de uma loja em Luanda

3
00:00:04,800 --> 00:00:07,200
e a secretária foi feita por um marceneiro local.`,
  chamada: {antes: 'Guardar setup', depois: 'Guardado', icone: 'guardar' as const},
};

const F = {
  '16x9': {w: 1920, h: 1080},
  '9x16': {w: 1080, h: 1920},
  '1x1': {w: 1080, h: 1080},
} as const;
type Fmt = keyof typeof F;
const FPS = 30;

type Def = {id: string; C: React.FC<any>; frames: number; formats: Fmt[]; themes: Theme[]; alfa: boolean; props: object; demo?: boolean};

const defs: Def[] = [
  {id: 'V1-intro', C: V.V1Intro, frames: 120, formats: ['16x9', '9x16'], themes: ['escuro', 'claro'], alfa: false, props: EXEMPLOS.intro},
  {id: 'V2-outro', C: V.V2Outro, frames: 150, formats: ['16x9', '9x16', '1x1'], themes: ['escuro', 'claro'], alfa: false, props: EXEMPLOS.outro},
  {id: 'V9-capitulo', C: V.V9Capitulo, frames: 90, formats: ['16x9', '9x16'], themes: ['escuro', 'claro'], alfa: false, props: {...EXEMPLOS.capitulo, faixa: false}},
  {id: 'V9-capitulo-faixa', C: V.V9Capitulo, frames: 90, formats: ['16x9', '9x16'], themes: ['escuro'], alfa: true, props: {...EXEMPLOS.capitulo, faixa: true}, demo: true},
  {id: 'V3-lower-third', C: V.V3LowerThird, frames: 150, formats: ['16x9', '9x16'], themes: ['escuro', 'claro'], alfa: true, props: EXEMPLOS.pessoa, demo: true},
  {id: 'V4-cartao-peca', C: V.V4CartaoPeca, frames: 150, formats: ['16x9', '9x16'], themes: ['escuro', 'claro'], alfa: true, props: EXEMPLOS.peca, demo: true},
  {id: 'V5-recibo', C: V.V5Recibo, frames: 240, formats: ['16x9', '9x16'], themes: ['escuro', 'claro'], alfa: true, props: EXEMPLOS.recibo, demo: true},
  {id: 'V6-contador-preco', C: V.V6Contador, frames: 120, formats: ['16x9', '9x16', '1x1'], themes: ['escuro', 'claro'], alfa: true, props: EXEMPLOS.contador, demo: true},
  {id: 'V7-etiqueta-versao', C: V.V7Versao, frames: 120, formats: ['16x9', '9x16'], themes: ['escuro', 'claro'], alfa: true, props: EXEMPLOS.versao, demo: true},
  {id: 'V8-marcador', C: V.V8Marcador, frames: 120, formats: ['16x9', '9x16'], themes: ['escuro'], alfa: true, props: EXEMPLOS.marcador, demo: true},
  {id: 'V10-transicao-varrimento', C: V.V10Transicao, frames: 20, formats: ['16x9', '9x16'], themes: ['escuro'], alfa: true, props: {tipo: 'varrimento'}, demo: true},
  {id: 'V10-transicao-ponto', C: V.V10Transicao, frames: 24, formats: ['16x9', '9x16'], themes: ['escuro'], alfa: true, props: {tipo: 'ponto'}, demo: true},
  {id: 'V10-transicao-deslize', C: V.V10Transicao, frames: 16, formats: ['16x9', '9x16'], themes: ['escuro'], alfa: true, props: {tipo: 'deslize'}, demo: true},
  {id: 'V11-legendas', C: V.V11Legendas, frames: 216, formats: ['16x9', '9x16'], themes: ['escuro', 'claro'], alfa: true, props: {srt: EXEMPLOS.srt}, demo: true},
  {id: 'V12-chamada-guardar', C: V.V12Chamada, frames: 120, formats: ['16x9', '9x16', '1x1'], themes: ['escuro', 'claro'], alfa: true, props: EXEMPLOS.chamada, demo: true},
];

const withDemo = (C: React.FC<any>): React.FC<any> => (props) => <V.Demo><C {...props} /></V.Demo>;

export const Pecas: React.FC = () => (
  <>
    {defs.flatMap((d) => d.formats.flatMap((fm) => d.themes.map((tema) => {
      const id = `${d.id}-${fm}-${tema}${d.alfa ? '-alfa' : ''}`.replace('-escuro-alfa', d.themes.length === 1 && d.id.startsWith('V10') ? '-alfa' : '-escuro-alfa');
      return <Composition key={id} id={id} component={d.C} durationInFrames={d.frames} fps={FPS} width={F[fm].w} height={F[fm].h} defaultProps={{tema, ...d.props}} />;
    })))}
    {/* Versões de demonstração (sobre um fundo de exemplo) para a página de pré-visualização */}
    {defs.filter((d) => d.demo).flatMap((d) => (['16x9', '9x16'] as Fmt[]).filter((fm) => d.formats.includes(fm)).map((fm) => {
      const id = `demo-${d.id}-${fm}`;
      return <Composition key={id} id={id} component={withDemo(d.C)} durationInFrames={d.id.startsWith('V10') ? 60 : d.frames} fps={FPS} width={F[fm].w} height={F[fm].h}
        defaultProps={{tema: 'escuro', ...d.props}} />;
    }))}
  </>
);
