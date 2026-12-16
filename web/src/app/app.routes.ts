import { Routes } from '@angular/router';
import {
  adminResolver,
  colecoesResolver,
  feedResolver,
  notificacoesResolver,
  perfilResolver,
  perguntasResolver,
  sessaoResolver,
  setupResolver,
} from './core/resolvers';

/**
 * `barra`: o que a moldura mostra no telemóvel. 'nenhuma' esconde cabeçalho e navegação
 * (a tela traz os seus); no desktop o cabeçalho aparece sempre, excepto em 'foco'.
 */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    resolve: { dados: feedResolver },
    runGuardsAndResolvers: 'paramsOrQueryParamsChange',
    title: 'setups.ao',
    loadComponent: () => import('./pages/feed/feed').then((m) => m.Feed),
  },
  {
    path: 'perguntas',
    resolve: { dados: perguntasResolver },
    title: 'Perguntas · setups.ao',
    loadComponent: () => import('./pages/perguntas/perguntas').then((m) => m.Perguntas),
  },
  {
    path: 'colecoes',
    resolve: { dados: colecoesResolver },
    title: 'Coleções · setups.ao',
    loadComponent: () => import('./pages/colecoes/colecoes').then((m) => m.Colecoes),
  },
  {
    path: 'colecoes/:id',
    resolve: { dados: colecoesResolver },
    title: 'Coleção · setups.ao',
    loadComponent: () =>
      import('./pages/colecoes/detalhes/colecoes-detalhes').then((m) => m.ColecaoDetalhe),
  },
  {
    path: 'notificacoes',
    resolve: { dados: notificacoesResolver },
    title: 'Notificações · setups.ao',
    loadComponent: () => import('./pages/notificacoes/notificacoes').then((m) => m.Notificacoes),
  },
  {
    path: 'perfil',
    resolve: { dados: perfilResolver },
    title: 'Perfil · setups.ao',
    loadComponent: () => import('./pages/perfil/perfil').then((m) => m.Perfil),
  },
  {
    path: 'perfil/:handle',
    resolve: { dados: perfilResolver },
    title: 'Perfil · setups.ao',
    loadComponent: () => import('./pages/perfil/perfil').then((m) => m.Perfil),
  },
  {
    path: 'definicoes',
    resolve: { dados: sessaoResolver },
    title: 'Definições · setups.ao',
    loadComponent: () => import('./pages/definicoes/definicoes').then((m) => m.Definicoes),
  },
  {
    path: 'entrar',
    title: 'Entrar · setups.ao',
    data: { barra: 'foco' },
    loadComponent: () => import('./pages/conta/entrar/entrar').then((m) => m.Entrar),
  },
  {
    path: 'criar-conta',
    title: 'Criar conta · setups.ao',
    data: { barra: 'foco' },
    loadComponent: () => import('./pages/conta/criar/criar-conta').then((m) => m.CriarConta),
  },
  {
    path: 'recuperar',
    title: 'Recuperar palavra-passe · setups.ao',
    data: { barra: 'foco' },
    loadComponent: () => import('./pages/conta/recuperar/recuperar-conta').then((m) => m.Recuperar),
  },
  {
    path: 'publicar',
    resolve: { dados: sessaoResolver },
    title: 'Nova versão · setups.ao',
    data: { barra: 'foco' },
    loadChildren: () => import('./pages/publicar/publicar.routes').then((m) => m.rotas),
  },
  {
    path: 'admin',
    resolve: { dados: adminResolver },
    title: 'Administração · setups.ao',
    loadComponent: () => import('./pages/admin/admin').then((m) => m.Admin),
  },
  {
    path: ':handle/comparar',
    resolve: { dados: setupResolver },
    title: 'Comparar versões · setups.ao',
    data: { barra: 'nenhuma' },
    loadComponent: () => import('./pages/comparar/comparar').then((m) => m.Comparar),
  },
  {
    path: ':handle',
    resolve: { dados: setupResolver },
    data: { barra: 'nenhuma' },
    loadComponent: () => import('./pages/setup/setup').then((m) => m.SetupPage),
  },
  {
    path: ':handle/:versao',
    resolve: { dados: setupResolver },
    data: { barra: 'nenhuma' },
    loadComponent: () => import('./pages/setup/setup').then((m) => m.SetupPage),
  },
  {
    path: '**',
    title: 'Página não encontrada · setups.ao',
    loadComponent: () =>
      import('./pages/nao-encontrado/nao-encontrado').then((m) => m.NaoEncontrado),
  },
];
