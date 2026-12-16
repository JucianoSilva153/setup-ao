import { Routes } from '@angular/router';
import { Detalhes } from './detalhes/detalhes';
import { Envios } from './envios';
import { Fotos } from './fotos/fotos';
import { Peca } from './peca/peca';
import { Pecas } from './pecas/pecas';
import { Previa } from './previa/previa';
import { Publicar } from './publicar';
import { RascunhoAtivo } from './rascunho-ativo';
import { Rever } from './rever/rever';

export const rotas: Routes = [
  {
    path: '',
    component: Publicar,
    providers: [Envios, RascunhoAtivo],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'fotos' },
      { path: 'fotos', component: Fotos },
      { path: 'pecas', component: Pecas },
      { path: 'pecas/:id', component: Peca },
      { path: 'detalhes', component: Detalhes },
      { path: 'rever', component: Rever },
      { path: 'previa', component: Previa },
      { path: '**', redirectTo: 'fotos' },
    ],
  },
];
