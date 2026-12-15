import React from 'react';
import {Composition} from 'remotion';
import {L3Simbolo} from '../logo/animations';
import * as S from './social';

// Conteúdo de exemplo (pt-AO). Fotos: põe o ficheiro em public/fotos/ e passa "foto": "nome.jpg" no JSON.
export const EXEMPLOS_SOCIAL = {
  capa: {titulo: 'Montei isto em Luanda', preco: 884500},
  story: {nome: 'Edson Mateus', utilizador: 'edsonmateus', cidade: 'Luanda', total: 884500, pecas: [
    {peca: 'Monitor LG 27GP850', preco: 385000, proveniencia: 'loja' as const},
    {peca: 'Secretária em umbila', preco: 210000, proveniencia: 'local' as const},
    {peca: 'Cadeira ergonómica', preco: 95000, proveniencia: 'segunda-mao' as const}]},
  carrossel: {titulo: 'Quanto custa este setup em Luanda?', autor: 'edsonmateus', url: 'setups.ao/u/edsonmateus',
    cambio: 'Câmbio de 15/12/2026 · 1 USD = 912 Kz', pecas: [
    {peca: 'Monitor LG 27GP850', categoria: 'Monitor', preco: 385000, proveniencia: 'loja' as const, origem: 'Loja em Luanda', original: 'USD 420'},
    {peca: 'Secretária em umbila', categoria: 'Secretária', preco: 210000, proveniencia: 'local' as const, origem: 'Marceneiro em Viana'},
    {peca: 'Cadeira ergonómica', categoria: 'Cadeira', preco: 95000, proveniencia: 'segunda-mao' as const, origem: 'Segunda mão'},
    {peca: 'Teclado Keychron K2', categoria: 'Teclado', preco: 78000, proveniencia: 'importado' as const, origem: 'Importado', original: 'USD 85'}]},
  frase: 'Setups de trabalho, estudo e lazer em Angola',
};

const FPS = 30;
export const Social: React.FC = () => (
  <>
    <Composition id="S1-capa-16x9-png" component={S.S1Capa} durationInFrames={1} fps={FPS} width={1280} height={720} defaultProps={EXEMPLOS_SOCIAL.capa} />
    <Composition id="S1-capa-9x16-png" component={S.S1Capa} durationInFrames={1} fps={FPS} width={1080} height={1920} defaultProps={EXEMPLOS_SOCIAL.capa} />
    {(['escuro', 'claro'] as const).flatMap((tema) => [
      <Composition key={`s2${tema}`} id={`S2-story-9x16-${tema}`} component={S.S2Story} durationInFrames={180} fps={FPS} width={1080} height={1920}
        defaultProps={{tema, ...EXEMPLOS_SOCIAL.story}} />,
      <Composition key={`s2p${tema}`} id={`S2-story-9x16-${tema}-png`} component={S.S2Story} durationInFrames={1} fps={FPS} width={1080} height={1920}
        defaultProps={{tema, parado: true, ...EXEMPLOS_SOCIAL.story}} />,
      <Composition key={`s3${tema}`} id={`S3-carrossel-4x5-${tema}-png`} component={S.S3Carrossel} durationInFrames={EXEMPLOS_SOCIAL.carrossel.pecas.length + 3}
        fps={FPS} width={1080} height={1350} defaultProps={{tema, ...EXEMPLOS_SOCIAL.carrossel}} />,
    ])}
    <Composition id="S4-avatar-1x1-png" component={S.S4Avatar} durationInFrames={1} fps={FPS} width={1080} height={1080} />
    <Composition id="S4-avatar-animado-gif" component={L3Simbolo} durationInFrames={60} fps={FPS} width={480} height={480}
      defaultProps={{theme: 'escuro' as const, background: true, size: 480}} />
    <Composition id="S4-avatar-animado-1x1" component={L3Simbolo} durationInFrames={60} fps={FPS} width={1080} height={1080}
      defaultProps={{theme: 'escuro' as const, background: true, size: 1080}} />
    <Composition id="S4-capa-x-png" component={S.S4CapaPerfil} durationInFrames={1} fps={FPS} width={1500} height={500}
      defaultProps={{tema: 'escuro' as const, frase: EXEMPLOS_SOCIAL.frase, seguro: {w: 0.8, h: 0.6}}} />
    <Composition id="S4-capa-linkedin-png" component={S.S4CapaPerfil} durationInFrames={1} fps={FPS} width={1584} height={396}
      defaultProps={{tema: 'escuro' as const, frase: EXEMPLOS_SOCIAL.frase, seguro: {w: 0.62, h: 0.62}}} />
    <Composition id="S4-capa-youtube-png" component={S.S4CapaPerfil} durationInFrames={1} fps={FPS} width={2560} height={1440}
      defaultProps={{tema: 'escuro' as const, frase: EXEMPLOS_SOCIAL.frase, seguro: {w: 0.6, h: 0.29}}} />
    <Composition id="S4-capa-facebook-png" component={S.S4CapaPerfil} durationInFrames={1} fps={FPS} width={1640} height={624}
      defaultProps={{tema: 'claro' as const, frase: EXEMPLOS_SOCIAL.frase, seguro: {w: 0.7, h: 0.6}}} />
  </>
);
