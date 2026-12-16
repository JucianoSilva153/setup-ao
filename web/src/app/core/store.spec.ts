import { TestBed } from '@angular/core/testing';
import { diferencas } from './diff';
import { lerNumero, total, valorOriginal } from './format';
import { Store } from './store';

describe('Store (dados mockados)', () => {
  let store: Store;
  beforeEach(() => {
    localStorage.clear();
    store = TestBed.inject(Store);
    store.entrarComo('joao.s');
  });

  it('o feed mostra só a versão mais recente de cada setup', () => {
    const donos = store.recentes().map((v) => v.userId);
    expect(new Set(donos).size).toBe(donos.length);
    for (const v of store.recentes()) expect(v.id).toBe(store.atual(v.userId)!.id);
  });

  it('publicar cria uma versão completa e deixa a anterior igual', () => {
    const antes = store.atual('joao.s')!;
    const copia = structuredClone(antes);
    store.iniciarRascunho(true);
    store.mudarRascunho({ change: 'Sem candeeiro', items: store.rascunho()!.items.slice(1) });
    const nova = store.publicar()!;
    expect(nova.n).toBe(antes.n + 1);
    expect(store.version(antes.id)).toEqual(copia);
    expect(nova.items.some((i) => antes.items.some((a) => a.id === i.id))).toBe(false);
    expect(diferencas(antes, nova).saiu.length).toBe(1);
    expect(store.rascunho()).toBeUndefined();
  });

  it('fundir produtos nunca altera preços nem aquisições', () => {
    const aquisicoes = () =>
      JSON.stringify(store.recentes().map((v) => v.items.map((i) => i.acquisition)));
    const antes = aquisicoes();
    const dup = store
      .products()
      .find((p) => p.status === 'pendente' && store.itensDoProduto(p.id))!;
    const destino = store.products().find((p) => p.status === 'confirmado')!;
    store.fundirProdutos(dup, destino);
    expect(store.itensDoProduto(dup.id)).toBe(0);
    expect(aquisicoes()).toBe(antes);
  });

  it('só quem perguntou marca a resposta útil', () => {
    const p = store.perguntas().find((x) => x.comment.id === 'q3')!;
    store.entrarComo('mira');
    store.marcarUtil(p.comment, p.respostas[0]);
    expect(
      store.perguntas().find((x) => x.comment.id === 'q3')!.comment.helpfulReplyId,
    ).toBeUndefined();
    store.entrarComo('joao.s');
    store.marcarUtil(p.comment, p.respostas[0]);
    expect(store.perguntas().find((x) => x.comment.id === 'q3')!.comment.helpfulReplyId).toBe(
      'q3r1',
    );
  });

  it('o setup de exemplo soma 842.500 Kz', () => {
    expect(total(store.atual('nelson.dev')!.items)).toBe(842_500);
  });
});

describe('números', () => {
  it('lê e escreve valores em formato angolano', () => {
    expect(lerNumero('1.250,50')).toBe(1250.5);
    expect(lerNumero('195')).toBe(195);
    expect(lerNumero('12.5')).toBe(12.5);
    expect(valorOriginal(1250.5)).toBe('1.250,50');
  });
});
