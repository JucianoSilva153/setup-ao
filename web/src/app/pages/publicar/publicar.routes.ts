import { Routes } from '@angular/router';
import { Envios } from './envios';
import { Peca } from './peca';
import { Publicar } from './publicar';
import { Detalhes, Fotos, Pecas, Previa, Rever } from './passos/passos';

export const rotas: Routes = [
  {
    path: '', component: Publicar, providers: [Envios],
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
