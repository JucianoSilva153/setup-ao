import { routes } from '../../app.routes';

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/**
 * Primeiros segmentos de endereço que não podem ser nomes de utilizador, porque
 * setups.ao/<nome> é a página do setup. Saem das rotas, para não ficarem desatualizados.
 */
export const RESERVADOS = [
  ...new Set(
    routes
      .map((r) => (r.path ?? '').split('/')[0])
      .filter((p) => p && !p.startsWith(':') && p !== '**'),
  ),
  'api',
];
