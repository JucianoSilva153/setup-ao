import React from 'react';
import {Composition} from 'remotion';
import {L1Assinatura, L2AssinaturaCurta, L3Simbolo, L4SimboloLogotipo, L5Loop, L6MarcaDeAgua} from './logo/animations';
import {Theme} from './brand';
import {Pecas} from './video/registo';
import {Social} from './social/registo-social';

const FPS = 30;
const THEMES: Theme[] = ['claro', 'escuro'];
// Proporções de vídeo com fundo e largura do logotipo em cada uma
const FORMATS = [
  {id: '16x9', w: 1920, h: 1080, logo: 880},
  {id: '9x16', w: 1080, h: 1920, logo: 760},
  {id: '1x1', w: 1080, h: 1080, logo: 720},
];
// Versão com alfa: tela justa ao logotipo, para pôr por cima de qualquer vídeo
const ALPHA = {w: 1600, h: 480, logo: 1300};

const logoAnims = [
  {id: 'L1-assinatura', C: L1Assinatura, frames: 90, formats: ['16x9', '9x16', '1x1']},
  {id: 'L2-assinatura-curta', C: L2AssinaturaCurta, frames: 36, formats: ['16x9', '9x16', '1x1']},
  {id: 'L4-simbolo-logotipo', C: L4SimboloLogotipo, frames: 84, formats: ['16x9', '9x16']},
];

export const Root: React.FC = () => (
  <>
    {logoAnims.flatMap(({id, C, frames, formats}) =>
      THEMES.flatMap((theme) => [
        ...FORMATS.filter((f) => formats.includes(f.id)).map((f) => (
          <Composition key={`${id}-${f.id}-${theme}`} id={`${id}-${f.id}-${theme}`} component={C}
            durationInFrames={frames} fps={FPS} width={f.w} height={f.h}
            defaultProps={{theme, background: true, logoWidth: f.logo}} />
        )),
        <Composition key={`${id}-alfa-${theme}`} id={`${id}-alfa-${theme}`} component={C}
          durationInFrames={frames} fps={FPS} width={ALPHA.w} height={ALPHA.h}
          defaultProps={{theme, background: false, logoWidth: ALPHA.logo}} />,
      ]),
    )}
    {THEMES.map((theme) => (
      <Composition key={`L3-${theme}`} id={`L3-simbolo-1x1-${theme}`} component={L3Simbolo}
        durationInFrames={60} fps={FPS} width={1080} height={1080} defaultProps={{theme, background: true, size: 640}} />
    ))}
    <Composition id="L3-simbolo-alfa" component={L3Simbolo} durationInFrames={60} fps={FPS} width={1080} height={1080}
      defaultProps={{theme: 'escuro' as Theme, background: false, size: 960}} />
    {THEMES.flatMap((theme) => [
      <Composition key={`L5-${theme}`} id={`L5-loop-1x1-${theme}`} component={L5Loop}
        durationInFrames={60} fps={FPS} width={1080} height={1080} defaultProps={{theme, background: true, size: 400}} />,
      <Composition key={`L5a-${theme}`} id={`L5-loop-alfa-${theme}`} component={L5Loop}
        durationInFrames={60} fps={FPS} width={512} height={512} defaultProps={{theme, background: false, size: 512}} />,
    ])}
    {(['branco', 'preto'] as const).map((cor) => (
      <Composition key={`L6-${cor}`} id={`L6-marca-de-agua-alfa-${cor}`} component={L6MarcaDeAgua}
        durationInFrames={90} fps={FPS} width={240} height={240} defaultProps={{cor}} />
    ))}
    <Pecas />
    <Social />
  </>
);
