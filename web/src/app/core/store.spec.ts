import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL, Eu, VersaoApi } from './api';
import { lerNumero, valorOriginal } from './format';
import { Store } from './store';

const URL = 'http://api.teste/api/v1';
const EU: Eu = {
  id: 'u1', handle: 'joao.s', name: 'João', email: 'joao@exemplo.ao', bio: '', location: 'Luanda',
  avatar: 0, role: 'utilizador', emailPrefs: { conversa: true, reacoes: true, resumo: true },
};
const versao = (o: Partial<VersaoApi> = {}): VersaoApi => ({
  id: 'v1', setupId: 's1', user: { id: 'u2', handle: 'nelson.dev', name: 'Nelson', avatar: 1 },
  n: 1, atual: true, title: 'Mesa', change: '', description: '', nicho: 'Trabalho',
  location: 'Talatona, Luanda', tags: [], createdAt: '2026-12-01T10:00:00Z', total: 0,
  items: [], photos: [], contagens: { gosto: 3, inspirador: 1, guardados: 0, comentarios: 0 },
  eu: { gosto: false, inspirador: false, guardado: false },
  provaSocial: { seguidos: [], outros: [], total: 0 },
  ...o,
} as VersaoApi);

/** Deixa as promessas do store avançarem até ao pedido seguinte. */
const tique = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

describe('Store (cache sobre a API)', () => {
  let store: Store;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: URL },
      ],
    });
    store = TestBed.inject(Store);
    http = TestBed.inject(HttpTestingController);
  });

  async function entrar(): Promise<void> {
    const p = store.carregar();
    await tique();
    http.expectOne(`${URL}/auth/me`).flush(EU);
    await p;
  }
  async function feed(itens: VersaoApi[]): Promise<void> {
    const p = store.carregarFeed({ nicho: 'Trabalho' });
    await tique();
    http.match(`${URL}/auth/me`).forEach((r) => r.flush(EU));
    await tique();
    const r = http.expectOne((x) => x.url === `${URL}/feed`);
    expect(r.request.params.get('nicho')).toBe('Trabalho');
    r.flush({ itens, seguinte: null, porNicho: { Trabalho: itens.length } });
    await tique();
    // Pedidos secundários do feed (cidades, novidades, sugestões, perguntas).
    for (const x of http.match(() => true)) x.flush(x.request.url.endsWith('/perguntas') ? { itens: [], seguinte: null } : []);
    await p;
  }

  it('o feed mostra o que a API devolveu, com os filtros no pedido', async () => {
    await entrar();
    await feed([versao()]);
    expect(store.recentes().map((v) => v.id)).toEqual(['v1']);
    expect(store.porNicho()).toEqual({ Trabalho: 1 });
  });

  it('reagir é otimista e volta atrás se a API falhar', async () => {
    await entrar();
    await feed([versao()]);
    const v = store.recentes()[0];
    expect(store.contagem(v, 'gosto')).toBe(3);
    store.reagir(v, 'gosto');
    expect(store.contagem(v, 'gosto')).toBe(4);
    http.expectOne(`${URL}/versoes/v1/reacoes/gosto`).flush(null, { status: 500, statusText: 'Erro' });
    await tique();
    expect(store.contagem(store.recentes()[0], 'gosto')).toBe(3);
  });

  it('entrar com dados errados devolve a mensagem para a tela', async () => {
    const p = store.entrar('joao@exemplo.ao', 'errada1');
    await tique();
    http.match(`${URL}/auth/me`).forEach((r) => r.flush(null, { status: 401, statusText: 'x' }));
    http.expectOne(`${URL}/auth/login`).flush(null, { status: 401, statusText: 'x' });
    expect(await p).toBe('Email ou palavra-passe incorretos.');
    expect(store.me()).toBeNull();
  });

  afterEach(() => http.verify({ ignoreCancelled: true }));
});

describe('números', () => {
  it('lê e escreve valores em formato angolano', () => {
    expect(lerNumero('1.250,50')).toBe(1250.5);
    expect(lerNumero('195')).toBe(195);
    expect(lerNumero('12.5')).toBe(12.5);
    expect(valorOriginal(1250.5)).toBe('1.250,50');
  });
});
