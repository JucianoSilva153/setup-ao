import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { FiltrosFeed } from './api';
import { Store } from './store';

/**
 * Carregam os dados da tela antes de ela abrir (também no servidor, para o SSR
 * já sair com conteúdo). Devolvem sempre `true`: um erro de rede não bloqueia a
 * navegação, a tela mostra o que estiver na cache.
 */
const pronto = (p: Promise<unknown>) => p.then(() => true, () => true);

export const feedResolver: ResolveFn<boolean> = (r) => {
  const q = r.queryParamMap;
  const num = (k: string) => (q.get(k) ? Number(q.get(k)) || undefined : undefined);
  const f: FiltrosFeed = {
    q: q.get('q') ?? undefined,
    nicho: q.get('nicho') ?? undefined,
    min: num('min'),
    max: num('max'),
    origem: q.get('origem') ?? undefined,
    peca: q.get('peca') ?? undefined,
    cidade: q.get('cidade') ?? undefined,
    ordem: (q.get('ordem') as FiltrosFeed['ordem']) ?? undefined,
  };
  return pronto(inject(Store).carregarFeed(f));
};

export const setupResolver: ResolveFn<boolean> = (r) =>
  pronto(inject(Store).carregarSetup(r.paramMap.get('handle')!));

export const perfilResolver: ResolveFn<boolean> = async (r) => {
  const store = inject(Store);
  await store.carregar();
  const h = r.paramMap.get('handle') ?? store.me()?.handle;
  return h ? pronto(store.carregarSetup(h)) : true;
};

export const perguntasResolver: ResolveFn<boolean> = () => pronto(inject(Store).carregarPerguntas());
export const notificacoesResolver: ResolveFn<boolean> = () =>
  pronto(inject(Store).carregarNotificacoes());
export const colecoesResolver: ResolveFn<boolean> = () => pronto(inject(Store).carregarColecoes());
export const adminResolver: ResolveFn<boolean> = () => pronto(inject(Store).carregarAdmin());
export const sessaoResolver: ResolveFn<boolean> = () => pronto(inject(Store).carregar());
