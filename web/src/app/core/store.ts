import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import {
  AlvoDenuncia,
  Categoria,
  Comment,
  Draft,
  Item,
  Moeda,
  Nicho,
  Notification,
  Origem,
  Product,
  SetupVersion,
  State,
  TipoNotificacao,
  TipoReacao,
  User,
} from './models';
import {
  Api,
  ComentarioApi,
  Eu,
  FiltrosFeed,
  NotificacaoApi,
  Perfil,
  UserMini,
  VersaoApi,
  novaChave,
} from './api';
import { Ui } from './ui';

/** Só o rascunho (e o que ele criou localmente) fica no browser; o resto vem da API. */
const CHAVE = 'sa-rascunho-v2';
const agora = () => new Date().toISOString();
const novoId = () => Math.random().toString(36).slice(2, 10);
/** Prefixo de produtos, lojas, coleções e comentários criados aqui, ainda sem id no servidor. */
const LOCAL = 'local-';

export interface Pergunta {
  comment: Comment;
  version: SetupVersion;
  respostas: Comment[];
  tema: string;
}

interface Novidade {
  user: User;
  version: SetupVersion;
  nova: boolean;
}

const vazio = (): State => ({
  users: [],
  products: [],
  stores: [],
  versions: [],
  comments: [],
  reactions: [],
  bookmarks: [],
  collections: [],
  follows: [],
  notifications: [],
  reports: [],
  audit: [],
  drafts: {},
  meId: null,
});

/**
 * Porta única de acesso a dados. O estado é uma cache do que a API devolveu: as telas leem-no
 * de forma imediata (como com os dados de exemplo) e os resolvers das rotas enchem-no antes de
 * cada tela abrir. As ações atualizam a cache logo (otimista) e desfazem se a API recusar.
 * Contagens: `base` guarda o total do servidor SEM a minha parte; a minha parte vive em
 * `reactions`, `bookmarks`, `likes` e `followers`, por isso as contas das telas continuam certas.
 */
@Injectable({ providedIn: 'root' })
export class Store {
  private readonly ui = inject(Ui);
  private readonly api = inject(Api);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly s = signal<State>(vazio());

  // Listas que a API ordena (o feed já não é "todas as versões").
  private readonly feedIds = signal<string[]>([]);
  readonly feedSeguinte = signal<string | null>(null);
  readonly porNicho = signal<Record<string, number>>({});
  readonly cidadesFeed = signal<string[]>([]);
  private readonly perguntasIds = signal<string[]>([]);
  private readonly temas = signal<Record<string, string>>({});
  private readonly novidadesApi = signal<{ userId: string; versionId: string; nova: boolean }[]>(
    [],
  );
  private readonly sugestoesIds = signal<string[]>([]);
  private readonly prova = signal<Record<string, { ids: string[]; total: number }>>({});
  private readonly destaques = signal<Record<string, Comment>>({});
  private readonly conversasCarregadas = signal<Set<string>>(new Set());
  private readonly guardadosIds = signal<string[]>([]);
  /** Contagens de perfil vindas da API: seguidores (sem mim) e respostas úteis. */
  private readonly perfis = signal<Record<string, { seguidores: number; uteis: number }>>({});
  private readonly porLerApi = signal(0);

  // ── Leitura ────────────────────────────────────────────────────────────
  readonly me = computed(() => this.s().users.find((u) => u.id === this.s().meId) ?? null);
  readonly users = computed(() => this.s().users);
  readonly products = computed(() => this.s().products);
  readonly stores = computed(() => this.s().stores);
  readonly reports = computed(() => this.s().reports);
  readonly audit = computed(() => this.s().audit);

  private readonly userMap = computed(() => new Map(this.s().users.map((u) => [u.id, u])));
  private readonly productMap = computed(() => new Map(this.s().products.map((p) => [p.id, p])));
  private readonly storeMap = computed(() => new Map(this.s().stores.map((x) => [x.id, x])));
  private readonly versionMap = computed(() => new Map(this.s().versions.map((v) => [v.id, v])));
  private readonly porUtilizador = computed(() => {
    const m = new Map<string, SetupVersion[]>();
    for (const v of this.s().versions) m.set(v.userId, [...(m.get(v.userId) ?? []), v]);
    m.forEach((l) => l.sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
    return m;
  });

  /** O feed, pela ordem e com os filtros que a API aplicou. */
  readonly recentes = computed(() =>
    this.feedIds()
      .map((id) => this.versionMap().get(id))
      .filter((v): v is SetupVersion => !!v),
  );

  user(id: string): User {
    return this.userMap().get(id) ?? desconhecido(id);
  }
  userPorHandle(h: string) {
    return this.s().users.find((u) => u.handle === h.toLowerCase());
  }
  version(id: string) {
    return this.versionMap().get(id);
  }
  versoes(userId: string): SetupVersion[] {
    return this.porUtilizador().get(userId) ?? [];
  }
  atual(userId: string): SetupVersion | undefined {
    return this.versoes(userId).at(-1);
  }

  produto(i: Item): Product | undefined {
    return i.productId ? this.productMap().get(i.productId) : undefined;
  }
  nome(i: Item): string {
    return this.produto(i)?.name ?? i.short;
  }
  loja(i: Item): string {
    return (i.acquisition.storeId && this.storeMap().get(i.acquisition.storeId)?.name) || '—';
  }

  reagiu(versionId: string, type: TipoReacao): boolean {
    const me = this.s().meId;
    return this.s().reactions.some(
      (r) => r.versionId === versionId && r.userId === me && r.type === type,
    );
  }
  contagem(v: SetupVersion, type: TipoReacao): number {
    return (
      v.base[type] +
      this.s().reactions.filter((r) => r.versionId === v.id && r.type === type).length
    );
  }
  reacoes(v: SetupVersion): number {
    return this.contagem(v, 'gosto') + this.contagem(v, 'inspirador');
  }
  guardados(v: SetupVersion): number {
    return v.base.guardados + this.s().bookmarks.filter((b) => b.versionId === v.id).length;
  }
  guardei(versionId: string): boolean {
    return this.s().bookmarks.some((b) => b.versionId === versionId && b.userId === this.s().meId);
  }

  /** Prova social calculada pela API (primeiro quem eu sigo). */
  provaSocial(v: SetupVersion): { users: User[]; seguidos: User[]; total: number } {
    const p = this.prova()[v.id] ?? { ids: [], total: 0 };
    const users = p.ids.map((id) => this.user(id));
    return { users, seguidos: users.filter((u) => this.sigo(u.id)), total: p.total };
  }

  sigo(userId: string): boolean {
    return this.s().follows.some((f) => f.from === this.s().meId && f.to === userId);
  }
  seguidores(userId: string): number {
    return (
      (this.perfis()[userId]?.seguidores ?? this.user(userId).baseFollowers) +
      this.s().follows.filter((f) => f.to === userId).length
    );
  }
  readonly aSeguir = computed(() =>
    this.s()
      .follows.filter((f) => f.from === this.s().meId)
      .map((f) => this.user(f.to)),
  );

  /** Versões mais recentes de quem sigo, com as novas primeiro (last_seen_at). */
  readonly novidades = computed<Novidade[]>(() =>
    this.novidadesApi()
      .filter((n) => this.sigo(n.userId))
      .flatMap((n) => {
        const v = this.version(n.versionId);
        return v ? [{ user: this.user(n.userId), version: v, nova: n.nova }] : [];
      }),
  );
  readonly sugestoes = computed(() =>
    this.sugestoesIds()
      .map((id) => this.user(id))
      .filter((u) => !this.sigo(u.id)),
  );

  // Conversa
  topo(versionId: string): Comment[] {
    return this.s()
      .comments.filter((c) => c.versionId === versionId && !c.parentId)
      .filter((c) => !c.deletedAt || this.respostas(c).length)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  respostas(c: Comment): Comment[] {
    return this.s()
      .comments.filter((r) => r.parentId === c.id && (!r.deletedAt || r.id === c.helpfulReplyId))
      .sort(
        (a, b) =>
          Number(b.id === c.helpfulReplyId) - Number(a.id === c.helpfulReplyId) ||
          a.createdAt.localeCompare(b.createdAt),
      );
  }
  nComentarios(versionId: string): number {
    if (!this.conversasCarregadas().has(versionId))
      return this.version(versionId)?.base.comentarios ?? 0;
    return this.s().comments.filter((c) => c.versionId === versionId && !c.deletedAt).length;
  }
  comentarioDestaque(versionId: string): Comment | undefined {
    if (!this.conversasCarregadas().has(versionId)) return this.destaques()[versionId];
    return this.topo(versionId).find((c) => !c.deletedAt);
  }
  readonly perguntas = computed<Pergunta[]>(() =>
    this.perguntasIds().flatMap((id) => {
      const comment = this.s().comments.find((c) => c.id === id);
      const version = comment && this.version(comment.versionId);
      if (!comment || !version || comment.deletedAt) return [];
      return [
        {
          comment,
          version,
          respostas: this.respostas(comment).filter((r) => !r.deletedAt),
          tema: this.temas()[id] ?? 'Geral',
        },
      ];
    }),
  );
  readonly perguntasAbertas = computed(() =>
    this.perguntas().filter((p) => !p.comment.helpfulReplyId),
  );
  respostasUteis(userId: string): number {
    return this.perfis()[userId]?.uteis ?? this.user(userId).baseHelpful;
  }

  // Coleções e notificações
  readonly minhasColecoes = computed(() =>
    this.s().collections.filter((c) => c.userId === this.s().meId),
  );
  readonly meusGuardados = computed(() => this.guardadosIds().filter((id) => this.guardei(id)));
  readonly minhasNotificacoes = computed(() =>
    this.s()
      .notifications.filter((n) => n.userId === this.s().meId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );
  readonly porLer = computed(() =>
    this.minhasNotificacoes().length
      ? this.minhasNotificacoes().filter((n) => !n.readAt).length
      : this.porLerApi(),
  );
  readonly rascunho = computed<Draft | undefined>(() => this.s().drafts[this.s().meId ?? '']);

  /** O que a comunidade sabe sobre um produto (pedido à API na primeira leitura). */
  private readonly resumos = signal<
    Record<string, { setups: number; donos: User[]; min: number; max: number }>
  >({});
  sobreProduto(productId: string) {
    const r = this.resumos()[productId];
    if (!r && this.browser && !productId.startsWith(LOCAL)) this.carregarProduto(productId);
    return r ?? { setups: 0, donos: [], min: 0, max: 0 };
  }
  itensDoProduto(productId: string): number {
    return (
      this.pecasPorProduto()[productId] ??
      this.s()
        .versions.flatMap((v) => v.items)
        .filter((i) => i.productId === productId).length
    );
  }
  private readonly citacoes = signal<Record<string, number>>({});
  citacoesLoja(nome: string): number {
    const k = nome.trim().toLowerCase();
    if (!k) return 0;
    if (!(k in this.citacoes()) && this.browser) {
      queueMicrotask(() => {
        if (k in this.citacoes()) return;
        this.citacoes.update((c) => ({ ...c, [k]: 0 }));
        this.api.citacoesLoja(nome.trim()).subscribe({
          next: (r) => this.citacoes.update((c) => ({ ...c, [k]: r.setups })),
          error: () => undefined,
        });
      });
    }
    return this.citacoes()[k] ?? 0;
  }

  // ── Carregar da API (resolvers e telas) ───────────────────────────────
  private sessaoPronta?: Promise<void>;
  /** Sessão e rascunho. Só no browser: o SSR pede sempre como visitante (T8). */
  carregar(): Promise<void> {
    return (this.sessaoPronta ??= this.carregarSessao());
  }
  private async carregarSessao(): Promise<void> {
    if (!this.browser) return;
    try {
      const raw = localStorage.getItem(CHAVE);
      if (raw) {
        const g = JSON.parse(raw) as Pick<State, 'drafts' | 'products' | 'stores'>;
        this.s.update((s) => ({
          ...s,
          drafts: g.drafts ?? {},
          products: juntar(s.products, g.products ?? []),
          stores: juntar(s.stores, g.stores ?? []),
        }));
      }
    } catch {
      /* rascunho ilegível: começa vazio */
    }
    try {
      this.entrarCom(await firstValueFrom(this.api.me()));
    } catch {
      /* sem sessão */
    }
  }

  private feedFiltros: FiltrosFeed = {};
  async carregarFeed(f: FiltrosFeed): Promise<void> {
    await this.carregar();
    this.feedFiltros = f;
    const r = await this.pedir(this.api.feed(f));
    if (!r) return;
    this.absorverVersoes(r.itens);
    this.feedIds.set(r.itens.map((v) => v.id));
    this.feedSeguinte.set(r.seguinte);
    if (r.porNicho) this.porNicho.set(r.porNicho);
    const extra: Promise<unknown>[] = [];
    if (!this.cidadesFeed().length)
      extra.push(this.pedir(this.api.cidades()).then((c) => c && this.cidadesFeed.set(c)));
    if (this.s().meId) extra.push(this.carregarNovidades(), this.carregarSugestoes());
    if (!this.perguntasIds().length) extra.push(this.carregarPerguntas());
    await Promise.all(extra);
  }
  async maisFeed(): Promise<void> {
    const cursor = this.feedSeguinte();
    if (!cursor) return;
    const r = await this.pedir(this.api.feed({ ...this.feedFiltros, cursor }));
    if (!r) return;
    this.absorverVersoes(r.itens);
    this.feedIds.update((l) => [...l, ...r.itens.map((v) => v.id).filter((id) => !l.includes(id))]);
    this.feedSeguinte.set(r.seguinte);
  }

  /** Setup de uma pessoa com todas as versões completas (para o histórico e as diferenças). */
  async carregarSetup(handle: string): Promise<void> {
    await this.carregar();
    const r = await this.pedir(this.api.setup(handle.toLowerCase()), true);
    if (!r) return;
    this.absorverPerfil(r.user);
    if (r.atual) this.absorverVersoes([r.atual]);
    const faltam = r.versoes.map((v) => v.id).filter((id) => id !== r.atual?.id);
    for (let i = 0; i < faltam.length; i += 24) {
      const l = await this.pedir(this.api.lote(faltam.slice(i, i + 24)));
      if (l) this.absorverVersoes(l);
    }
    await Promise.all(r.versoes.map((v) => this.carregarConversa(v.id)));
  }
  async carregarConversa(versionId: string): Promise<void> {
    const r = await this.pedir(this.api.comentarios(versionId));
    if (!r) return;
    this.absorverUsers(r.flatMap((c) => [c.user, ...c.respostas.map((x) => x.user)]));
    this.s.update((s) => ({
      ...s,
      comments: [
        ...s.comments.filter((c) => c.versionId !== versionId),
        ...r.flatMap((c) => [c, ...c.respostas]).map((c) => this.comentario(c)),
      ],
    }));
    this.conversasCarregadas.update((l) => new Set(l).add(versionId));
  }
  async carregarPerguntas(): Promise<void> {
    await this.carregar();
    const r = await this.pedir(this.api.perguntas(false));
    if (!r) return;
    const versoes = [...new Set(r.itens.map((p) => p.version.id))].filter((id) => !this.version(id));
    for (let i = 0; i < versoes.length; i += 24) {
      const l = await this.pedir(this.api.lote(versoes.slice(i, i + 24)));
      if (l) this.absorverVersoes(l);
    }
    const comentarios = r.itens.flatMap((p) => [p.comment, ...p.comment.respostas]);
    this.absorverUsers(comentarios.map((c) => c.user));
    this.s.update((s) => ({
      ...s,
      comments: juntar(
        s.comments,
        comentarios.map((c) => this.comentario(c)),
      ),
    }));
    this.perguntasIds.set(r.itens.map((p) => p.comment.id));
    this.temas.update((t) => ({
      ...t,
      ...Object.fromEntries(r.itens.map((p) => [p.comment.id, p.tema])),
    }));
  }
  async carregarNotificacoes(): Promise<void> {
    await this.carregar();
    if (!this.s().meId) return;
    const r = await this.pedir(this.api.notificacoes());
    if (!r) return;
    this.absorverUsers(r.itens.map((n) => n.actor));
    this.s.update((s) => ({
      ...s,
      notifications: r.itens.map((n) => this.notificacao(n, s.meId!)),
    }));
  }
  async carregarColecoes(): Promise<void> {
    await this.carregar();
    if (!this.s().meId) return;
    const [cols, guardados] = await Promise.all([
      this.pedir(this.api.colecoes()),
      this.pedir(this.api.guardados()),
    ]);
    if (guardados) {
      this.absorverVersoes(guardados.itens);
      this.guardadosIds.set(guardados.itens.map((v) => v.id));
    }
    if (!cols) return;
    await this.carregarVersoes([...new Set(cols.flatMap((c) => c.versionIds))]);
    this.s.update((s) => ({
      ...s,
      collections: cols.map((c) => ({
        id: c.id,
        userId: s.meId!,
        name: c.name,
        versionIds: c.versionIds,
      })),
    }));
  }
  async carregarNovidades(): Promise<void> {
    const r = await this.pedir(this.api.novidades());
    if (!r) return;
    await this.carregarVersoes(r.map((n) => n.version.id));
    this.absorverUsers(r.map((n) => n.user));
    this.novidadesApi.set(
      r.map((n) => ({ userId: n.user.id, versionId: n.version.id, nova: n.nova })),
    );
  }
  async carregarSugestoes(): Promise<void> {
    const r = await this.pedir(this.api.sugestoes());
    if (!r) return;
    this.absorverUsers(r);
    this.sugestoesIds.set(r.map((u) => u.id));
  }
  /** Versões avulsas que ainda não estão na cache. */
  async carregarVersoes(ids: string[]): Promise<void> {
    const faltam = ids.filter((id) => !this.version(id));
    for (let i = 0; i < faltam.length; i += 24) {
      const l = await this.pedir(this.api.lote(faltam.slice(i, i + 24)));
      if (l) this.absorverVersoes(l);
    }
  }
  private carregarProduto(id: string): void {
    queueMicrotask(() => {
      if (this.resumos()[id]) return;
      this.resumos.update((r) => ({ ...r, [id]: { setups: 0, donos: [], min: 0, max: 0 } }));
      this.api.produto(id).subscribe({
        next: (r) => {
          this.absorverUsers(r.donos);
          this.resumos.update((x) => ({
            ...x,
            [id]: {
              setups: r.setups,
              donos: r.donos.map((u) => this.user(u.id)),
              min: r.min,
              max: r.max,
            },
          }));
        },
        error: () => undefined,
      });
    });
  }

  /** Pede à API; em erro mostra um aviso e devolve undefined. */
  private async pedir<T>(o: Observable<T>, silencio404 = false): Promise<T | undefined> {
    try {
      return await firstValueFrom(o);
    } catch (e) {
      const st = (e as HttpErrorResponse).status;
      if (st === 404 && silencio404) return undefined;
      if (st === 401) this.sairLocal();
      else if (this.browser)
        this.ui.toast(
          st === 0
            ? 'Sem ligação. Verifica a rede e tenta de novo.'
            : 'Não foi possível carregar. Tenta de novo.',
        );
      return undefined;
    }
  }

  // ── Conversão API → modelos da interface ──────────────────────────────
  private absorverUsers(l: (UserMini | undefined)[]): void {
    const novos = l.filter((u): u is UserMini => !!u).map((u) => this.mini(u));
    if (!novos.length) return;
    this.s.update((s) => ({
      ...s,
      users: juntar(s.users, novos, (antigo, novo) => ({
        ...antigo,
        handle: novo.handle,
        name: novo.name,
        avatar: novo.avatar,
      })),
    }));
  }
  private mini(u: UserMini): User {
    return { ...desconhecido(u.id), handle: u.handle, name: u.name, avatar: avatar(u.avatar) };
  }
  private absorverPerfil(p: Perfil): void {
    const me = this.s().meId;
    this.absorverUsers([p]);
    this.s.update((s) => ({
      ...s,
      users: s.users.map((u) => (u.id === p.id ? { ...u, bio: p.bio, location: p.location } : u)),
      follows: me
        ? [
            ...s.follows.filter((f) => !(f.from === me && f.to === p.id)),
            ...(p.sigo ? [{ from: me, to: p.id, lastSeenAt: agora() }] : []),
          ]
        : s.follows,
    }));
    this.perfis.update((x) => ({
      ...x,
      [p.id]: { seguidores: p.seguidores - Number(p.sigo), uteis: p.respostasUteis },
    }));
  }
  private absorverVersoes(l: VersaoApi[]): void {
    if (!l.length) return;
    const me = this.s().meId;
    this.absorverUsers(
      l.flatMap((v) => [
        v.user,
        ...v.provaSocial.seguidos,
        ...v.provaSocial.outros,
        v.destaque?.user,
      ]),
    );
    const versoes: SetupVersion[] = l.map((v) => ({
      id: v.id,
      userId: v.user.id,
      n: v.n,
      title: v.title,
      change: v.change,
      description: v.description,
      nicho: v.nicho as Nicho,
      location: v.location,
      tags: v.tags,
      createdAt: v.createdAt,
      photos: v.photos.map((f) => ({ id: f.id, src: f.src ?? f.thumb, imageId: f.imageId })),
      items: v.items.map((i) => ({
        id: i.id,
        productId: i.productId,
        short: i.short,
        category: i.category as Categoria,
        acquisition: {
          origin: i.acquisition.origin as Origem,
          storeId: i.acquisition.storeId,
          date: i.acquisition.date ?? '',
          condition: i.acquisition.condition,
          amount: i.acquisition.amount,
          currency: i.acquisition.currency as Moeda,
          rate: i.acquisition.rate,
          priceAoa: i.acquisition.priceAoa,
          freight: i.acquisition.freight,
          taxes: i.acquisition.taxes,
        },
        pin: i.pin,
      })),
      base: {
        gosto: v.contagens.gosto - Number(!!v.eu?.gosto),
        inspirador: v.contagens.inspirador - Number(!!v.eu?.inspirador),
        guardados: v.contagens.guardados - Number(!!v.eu?.guardado),
        comentarios: v.contagens.comentarios,
      },
    }));
    const produtos: Product[] = l.flatMap((v) =>
      v.items
        .filter((i) => i.productId)
        .map((i) => ({
          id: i.productId!,
          name: i.name,
          brand: i.brand ?? '',
          category: i.category as Categoria,
          status: 'confirmado' as const,
          createdAt: v.createdAt,
        })),
    );
    const lojas = l.flatMap((v) =>
      v.items
        .filter((i) => i.acquisition.storeId)
        .map((i) => ({ id: i.acquisition.storeId!, name: i.acquisition.store ?? '' })),
    );
    const ids = new Set(l.map((v) => v.id));
    this.s.update((s) => ({
      ...s,
      versions: juntar(s.versions, versoes),
      products: juntar(s.products, produtos, (a) => a),
      stores: juntar(s.stores, lojas),
      reactions: me
        ? [
            ...s.reactions.filter((r) => !(ids.has(r.versionId) && r.userId === me)),
            ...l.flatMap((v) =>
              (['gosto', 'inspirador'] as const)
                .filter((t) => v.eu?.[t])
                .map((type) => ({ versionId: v.id, userId: me, type })),
            ),
          ]
        : s.reactions,
      bookmarks: me
        ? [
            ...s.bookmarks.filter((b) => !(ids.has(b.versionId) && b.userId === me)),
            ...l.filter((v) => v.eu?.guardado).map((v) => ({ versionId: v.id, userId: me })),
          ]
        : s.bookmarks,
    }));
    this.prova.update((p) => ({
      ...p,
      ...Object.fromEntries(
        l.map((v) => [
          v.id,
          {
            ids: [...v.provaSocial.seguidos, ...v.provaSocial.outros].map((u) => u.id),
            total: v.provaSocial.total,
          },
        ]),
      ),
    }));
    this.destaques.update((d) => ({
      ...d,
      ...Object.fromEntries(
        l
          .filter((v) => v.destaque)
          .map((v) => [
            v.id,
            {
              id: v.destaque!.id,
              versionId: v.id,
              userId: v.destaque!.user.id,
              body: v.destaque!.body,
              createdAt: v.destaque!.createdAt,
              likes: [],
              baseLikes: 0,
              followers: [],
              baseFollowers: 0,
            } satisfies Comment,
          ]),
      ),
    }));
  }
  private comentario(c: ComentarioApi): Comment {
    const me = this.s().meId ?? '';
    return {
      id: c.id,
      versionId: c.versionId,
      userId: c.user?.id ?? '',
      parentId: c.parentId,
      itemId: c.itemId,
      body: c.body ?? '',
      createdAt: c.createdAt,
      deletedAt: c.removido ? c.createdAt : undefined,
      likes: c.gostei ? [me] : [],
      baseLikes: c.gostos - Number(c.gostei),
      helpfulReplyId: c.helpfulReplyId,
      followers: c.queroSaber ? [me] : [],
      baseFollowers: c.queremSaber - Number(c.queroSaber),
    };
  }
  private notificacao(n: NotificacaoApi, userId: string): Notification {
    return {
      id: n.id,
      userId,
      actorId: n.actor.id,
      type: n.type as TipoNotificacao,
      text: n.text,
      link: n.link,
      fragment: n.fragment,
      createdAt: n.createdAt,
      readAt: n.readAt,
    };
  }

  // ── Persistência local (só o rascunho) ─────────────────────────────────
  private mudar(fn: (s: State) => State): void {
    this.s.update(fn);
    if (!this.browser) return;
    try {
      const s = this.s();
      const locais = <T extends { id: string }>(l: T[]) => l.filter((x) => x.id.startsWith(LOCAL));
      localStorage.setItem(
        CHAVE,
        JSON.stringify({ drafts: s.drafts, products: locais(s.products), stores: locais(s.stores) }),
      );
    } catch {
      this.ui.toast('O browser ficou sem espaço. O rascunho pode perder-se ao fechar a página.');
    }
  }
  /** Com a API não há dados de exemplo para repor (o botão só existe em MODO_DEMO). */
  repor(): void {
    this.ui.toast('Com a API ligada não há dados de exemplo para repor.');
  }

  /** Executa na API e, se falhar, repõe o estado anterior e avisa. */
  private async tentar(
    o: Observable<unknown>,
    antes: State,
    erro = 'Não foi possível guardar. Tenta de novo.',
  ): Promise<boolean> {
    try {
      await firstValueFrom(o, { defaultValue: undefined });
      return true;
    } catch (e) {
      this.s.set(antes);
      const st = (e as HttpErrorResponse).status;
      if (st === 401) {
        this.sairLocal();
        this.ui.pedirSessao.set('A tua sessão terminou. Entra de novo.');
      } else
        this.ui.toast(
          st === 0 ? 'Sem ligação. Tenta de novo quando a rede voltar.' : (mensagem(e) ?? erro),
        );
      return false;
    }
  }

  // ── Sessão ─────────────────────────────────────────────────────────────
  /** Devolve true se há sessão; senão pede para entrar. */
  exigeSessao(motivo: string): boolean {
    if (this.s().meId) return true;
    this.ui.pedirSessao.set(motivo);
    return false;
  }
  private entrarCom(eu: Eu): void {
    const u: User = {
      id: eu.id,
      handle: eu.handle,
      name: eu.name,
      email: eu.email,
      bio: eu.bio,
      location: eu.location,
      avatar: avatar(eu.avatar),
      role: eu.role,
      baseFollowers: 0,
      baseHelpful: 0,
      emailPrefs: eu.emailPrefs,
    };
    this.s.update((s) => ({
      ...s,
      users: juntar(s.users, [u], (a, n) => ({ ...a, ...n, baseFollowers: a.baseFollowers })),
      meId: u.id,
    }));
    this.api.porLer().subscribe({ next: (r) => this.porLerApi.set(r.porLer), error: () => undefined });
  }
  /** Só existe na demonstração com dados de exemplo. */
  entrarComo(_userId: string): void {
    this.ui.toast('As contas de exemplo não existem com a API ligada.');
  }
  /** Entra com email e palavra-passe. Devolve uma mensagem de erro, ou null se entrou. */
  async entrar(email: string, password = ''): Promise<string | null> {
    try {
      this.entrarCom(await firstValueFrom(this.api.entrar(email.trim(), password)));
      return null;
    } catch (e) {
      return (e as HttpErrorResponse).status === 0
        ? 'Sem ligação. Tenta de novo.'
        : 'Email ou palavra-passe incorretos.';
    }
  }
  private sairLocal(): void {
    this.s.update((s) => ({
      ...s,
      meId: null,
      reactions: [],
      bookmarks: [],
      follows: [],
      notifications: [],
      collections: [],
    }));
    this.porLerApi.set(0);
  }
  sair(): void {
    this.sairLocal();
    this.api.sair().subscribe({ error: () => undefined });
  }
  /** Cria a conta. Devolve os erros por campo (vazio se correu bem). */
  async registar(
    name: string,
    handle: string,
    email: string,
    password = '',
  ): Promise<Record<string, string>> {
    try {
      this.entrarCom(
        await firstValueFrom(this.api.registar({ displayName: name, handle, email, password })),
      );
      return {};
    } catch (e) {
      return erros(e);
    }
  }
  /** Muda o perfil e as preferências. Devolve os erros por campo (vazio se correu bem). */
  async atualizarPerfil(dados: Partial<User>): Promise<Record<string, string>> {
    const antes = this.s();
    this.mudar((s) => ({
      ...s,
      users: s.users.map((u) => (u.id === s.meId ? { ...u, ...dados } : u)),
    }));
    try {
      if (dados.emailPrefs) await firstValueFrom(this.api.preferencias(dados.emailPrefs));
      const { name, handle, bio, location, avatar: av } = dados;
      if ([name, handle, bio, location, av].some((x) => x !== undefined))
        this.entrarCom(
          await firstValueFrom(this.api.atualizarPerfil({ name, handle, bio, location, avatar: av })),
        );
      return {};
    } catch (e) {
      this.s.set(antes);
      return erros(e);
    }
  }

  // ── Ações sociais ──────────────────────────────────────────────────────
  reagir(v: SetupVersion, type: TipoReacao): void {
    if (!this.exigeSessao('Entra para reagir a este setup.')) return;
    const antes = this.s();
    const on = this.reagiu(v.id, type);
    this.mudar((s) => ({
      ...s,
      reactions: on
        ? s.reactions.filter(
            (r) => !(r.versionId === v.id && r.userId === s.meId && r.type === type),
          )
        : [...s.reactions, { versionId: v.id, userId: s.meId!, type }],
    }));
    this.tentar(this.api.reagir(v.id, type, !on), antes);
  }
  alternarSeguir(u: User): void {
    if (!this.exigeSessao(`Entra para seguir @${u.handle}.`)) return;
    const antes = this.s();
    const on = this.sigo(u.id);
    this.mudar((s) => ({
      ...s,
      follows: on
        ? s.follows.filter((f) => !(f.from === s.meId && f.to === u.id))
        : [...s.follows, { from: s.meId!, to: u.id, lastSeenAt: agora() }],
    }));
    this.tentar(on ? this.api.deixarDeSeguir(u.handle) : this.api.seguir(u.handle), antes);
  }
  marcarVisto(userId: string): void {
    const n = this.novidadesApi().find((x) => x.userId === userId && x.nova);
    if (!n) return;
    this.novidadesApi.update((l) => l.map((x) => (x === n ? { ...x, nova: false } : x)));
    this.api.visto(this.user(userId).handle).subscribe({ error: () => undefined });
  }

  // ── Guardar ────────────────────────────────────────────────────────────
  alternarGuardar(v: SetupVersion): void {
    if (!this.exigeSessao('Entra para guardar setups.')) return;
    const antes = this.s();
    if (this.guardei(v.id)) {
      // Tirar dos guardados também tira das coleções; o "Repor" devolve tudo como estava.
      const cols = antes.collections.filter(
        (c) => c.userId === antes.meId && c.versionIds.includes(v.id),
      );
      this.mudar((s) => ({
        ...s,
        bookmarks: s.bookmarks.filter((b) => !(b.versionId === v.id && b.userId === s.meId)),
        collections: s.collections.map((c) =>
          c.userId === s.meId ? { ...c, versionIds: c.versionIds.filter((x) => x !== v.id) } : c,
        ),
      }));
      this.tentar(this.api.guardar(v.id, false), antes).then((ok) => {
        if (!ok) return;
        const n = cols.length;
        this.ui.toast(
          n
            ? `Removido dos guardados e de ${n === 1 ? '1 coleção' : `${n} coleções`}`
            : 'Removido dos guardados',
          'Repor',
          () => {
            this.s.update((s) => ({
              ...s,
              bookmarks: antes.bookmarks,
              collections: antes.collections,
            }));
            this.api.guardar(v.id, true).subscribe({ error: () => undefined });
            for (const c of cols)
              this.api.naColecao(c.id, v.id, true).subscribe({ error: () => undefined });
          },
        );
      });
    } else {
      this.guardarLocal(v.id);
      this.tentar(this.api.guardar(v.id, true), antes).then(
        (ok) =>
          ok &&
          this.ui.toast(`Guardaste a v${v.n}`, 'Pôr numa coleção', () =>
            this.ui.guardarVersao.set(v.id),
          ),
      );
    }
  }
  private guardarLocal(versionId: string): void {
    if (this.guardei(versionId)) return;
    this.mudar((s) => ({ ...s, bookmarks: [...s.bookmarks, { versionId, userId: s.meId! }] }));
    this.guardadosIds.update((l) => [versionId, ...l.filter((x) => x !== versionId)]);
  }
  alternarNaColecao(colId: string, versionId: string): void {
    const antes = this.s();
    const on = !!antes.collections.find((c) => c.id === colId)?.versionIds.includes(versionId);
    if (!on) this.guardarLocal(versionId);
    this.mudar((s) => ({
      ...s,
      collections: s.collections.map((c) =>
        c.id !== colId
          ? c
          : {
              ...c,
              versionIds: on
                ? c.versionIds.filter((x) => x !== versionId)
                : [...c.versionIds, versionId],
            },
      ),
    }));
    this.tentar(this.api.naColecao(colId, versionId, !on), antes);
  }
  async criarColecao(name: string, versionId?: string): Promise<void> {
    const antes = this.s();
    const id = `${LOCAL}${novoId()}`;
    if (versionId) this.guardarLocal(versionId);
    this.mudar((s) => ({
      ...s,
      collections: [
        ...s.collections,
        { id, userId: s.meId!, name, versionIds: versionId ? [versionId] : [] },
      ],
    }));
    try {
      const c = await firstValueFrom(this.api.criarColecao(name, versionId));
      this.s.update((s) => ({
        ...s,
        collections: s.collections.map((x) => (x.id === id ? { ...x, id: c.id } : x)),
      }));
    } catch (e) {
      this.s.set(antes);
      this.ui.toast(mensagem(e) ?? 'Não foi possível criar a coleção.');
    }
  }
  renomearColecao(id: string, name: string): void {
    const antes = this.s();
    this.mudar((s) => ({
      ...s,
      collections: s.collections.map((c) => (c.id === id ? { ...c, name } : c)),
    }));
    this.tentar(this.api.renomearColecao(id, name), antes);
  }
  apagarColecao(id: string): void {
    const antes = this.s();
    this.mudar((s) => ({ ...s, collections: s.collections.filter((c) => c.id !== id) }));
    this.tentar(this.api.apagarColecao(id), antes);
  }

  // ── Conversa ───────────────────────────────────────────────────────────
  async comentar(
    v: SetupVersion,
    body: string,
    o: { parentId?: string; itemId?: string } = {},
  ): Promise<void> {
    if (!this.exigeSessao('Entra para perguntar ou responder.')) return;
    const antes = this.s();
    const temp: Comment = {
      id: `${LOCAL}${novoId()}`,
      versionId: v.id,
      userId: this.s().meId!,
      body,
      createdAt: agora(),
      ...o,
      likes: [],
      baseLikes: 0,
      followers: [],
      baseFollowers: 0,
    };
    this.mudar((s) => ({ ...s, comments: [...s.comments, temp] }));
    this.conversasCarregadas.update((l) => new Set(l).add(v.id));
    try {
      const c = await firstValueFrom(this.api.comentar(v.id, { body, ...o }, novaChave()));
      this.s.update((s) => ({
        ...s,
        comments: s.comments.map((x) => (x.id === temp.id ? this.comentario(c) : x)),
      }));
    } catch (e) {
      this.s.set(antes);
      this.ui.toast(mensagem(e) ?? 'O comentário não foi enviado. Tenta de novo.');
    }
  }
  private mudarComentario(id: string, fn: (c: Comment, me: string) => Comment): void {
    this.mudar((s) => ({
      ...s,
      comments: s.comments.map((c) => (c.id === id ? fn(c, s.meId!) : c)),
    }));
  }
  gostarComentario(c: Comment): void {
    if (!this.exigeSessao('Entra para gostar de comentários.')) return;
    const antes = this.s();
    const on = c.likes.includes(antes.meId!);
    this.mudarComentario(c.id, (x, me) => ({
      ...x,
      likes: on ? x.likes.filter((i) => i !== me) : [...x.likes, me],
    }));
    this.tentar(this.api.gostarComentario(c.id, !on), antes);
  }
  queroSaber(c: Comment): void {
    if (!this.exigeSessao('Entra para seguir esta pergunta.')) return;
    const antes = this.s();
    const on = c.followers.includes(antes.meId!);
    this.mudarComentario(c.id, (x, me) => ({
      ...x,
      followers: on ? x.followers.filter((i) => i !== me) : [...x.followers, me],
    }));
    this.tentar(this.api.queroSaber(c.id, !on), antes);
  }
  /** Só quem perguntou marca; uma resposta útil por pergunta. */
  marcarUtil(pergunta: Comment, resposta: Comment): void {
    if (pergunta.userId !== this.s().meId) return;
    const antes = this.s();
    const on = pergunta.helpfulReplyId === resposta.id;
    this.mudar((s) => ({
      ...s,
      comments: s.comments.map((c) =>
        c.id === pergunta.id ? { ...c, helpfulReplyId: on ? undefined : resposta.id } : c,
      ),
    }));
    this.tentar(this.api.marcarUtil(pergunta.id, on ? null : resposta.id), antes);
  }
  apagarComentario(c: Comment): void {
    const antes = this.s();
    this.mudarComentario(c.id, (x) => ({ ...x, deletedAt: agora() }));
    this.tentar(this.api.apagarComentario(c.id), antes);
  }
  denunciar(
    target: AlvoDenuncia,
    targetId: string,
    _label: string,
    _link: string,
    reason: string,
    details: string,
  ): void {
    const alvo = target === 'comentário' ? 'comentario' : target;
    this.api.denunciar({ target: alvo, targetId, reason, details }).subscribe({
      error: (e) => this.ui.toast(mensagem(e) ?? 'A denúncia não foi enviada. Tenta de novo.'),
    });
  }

  // ── Notificações ───────────────────────────────────────────────────────
  lerNotificacao(id: string): void {
    this.mudar((s) => ({
      ...s,
      notifications: s.notifications.map((n) =>
        n.id === id && !n.readAt ? { ...n, readAt: agora() } : n,
      ),
    }));
    this.api.lerNotificacao(id).subscribe({ error: () => undefined });
  }
  lerTodas(): void {
    this.mudar((s) => ({
      ...s,
      notifications: s.notifications.map((n) =>
        n.userId === s.meId && !n.readAt ? { ...n, readAt: agora() } : n,
      ),
    }));
    this.porLerApi.set(0);
    this.api.lerTodas().subscribe({ error: () => undefined });
  }

  // ── Publicar ───────────────────────────────────────────────────────────
  /** Derivar só pré-preenche: a versão nova não fica ligada à anterior. */
  iniciarRascunho(derivar: boolean): void {
    const base = this.atual(this.s().meId!);
    const n = (base?.n ?? 0) + 1;
    const d: Draft =
      base && derivar
        ? {
            n,
            baseN: base.n,
            baseVersionId: base.id,
            title: base.title,
            change: '',
            description: base.description,
            nicho: base.nicho,
            location: base.location,
            tags: [...base.tags],
            items: structuredClone(base.items),
            photos: structuredClone(base.photos),
            savedAt: agora(),
          }
        : {
            n,
            title: '',
            change: '',
            description: '',
            nicho: 'Programação',
            location: '',
            tags: [],
            items: [],
            photos: [],
            savedAt: agora(),
          };
    this.mudar((s) => ({ ...s, drafts: { ...s.drafts, [s.meId!]: d } }));
  }
  mudarRascunho(dados: Partial<Draft>): void {
    const d = this.rascunho();
    if (d)
      this.mudar((s) => ({
        ...s,
        drafts: { ...s.drafts, [s.meId!]: { ...d, ...dados, savedAt: agora() } },
      }));
  }
  apagarRascunho(): void {
    this.mudar((s) => {
      const drafts = { ...s.drafts };
      delete drafts[s.meId!];
      return { ...s, drafts };
    });
  }
  guardarPeca(item: Item): void {
    const d = this.rascunho();
    if (!d) return;
    const existe = d.items.some((i) => i.id === item.id);
    this.mudarRascunho({
      items: existe ? d.items.map((i) => (i.id === item.id ? item : i)) : [...d.items, item],
    });
  }
  novaPecaId(): string {
    return novoId();
  }
  /** Encontra a loja pelo nome ou regista-a no rascunho; o servidor cria-a ao publicar. */
  lojaPorNome(nome: string): string | undefined {
    const name = nome.trim();
    if (!name) return undefined;
    const st = this.s().stores.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (st) return st.id;
    const id = `${LOCAL}${novoId()}`;
    this.mudar((s) => ({ ...s, stores: [...s.stores, { id, name }] }));
    return id;
  }
  /** Produto novo do rascunho; ao publicar vai só o nome e o servidor cria-o pendente. */
  criarProduto(name: string, category: Product['category']): string {
    const id = `${LOCAL}${novoId()}`;
    this.mudar((s) => ({
      ...s,
      products: [
        ...s.products,
        { id, name: name.trim(), brand: '', category, status: 'pendente', createdAt: agora() },
      ],
    }));
    return id;
  }
  /** Junta à cache lojas sugeridas pela API (para a lista do campo Loja). */
  conhecerLojas(l: { id: string; name: string }[]): void {
    this.s.update((s) => ({ ...s, stores: juntar(s.stores, l, (a) => a) }));
  }
  /** Junta à cache produtos sugeridos pela API, para o formulário da peça os poder escolher. */
  conhecerProdutos(l: Product[]): void {
    this.s.update((s) => ({ ...s, products: juntar(s.products, l, (a) => a) }));
  }
  /**
   * Publica o rascunho. A Idempotency-Key fica presa ao rascunho: se a resposta se perder e a
   * pessoa tocar outra vez, o servidor devolve a mesma versão em vez de criar outra.
   */
  async publicar(): Promise<SetupVersion | undefined> {
    const d = this.rascunho();
    const me = this.me();
    if (!d || !me) return undefined;
    if (d.photos.some((f) => !f.imageId)) {
      this.ui.toast('Ainda há fotos a enviar. Espera que acabem e tenta de novo.');
      return undefined;
    }
    const chave = d.chave ?? novaChave();
    if (!d.chave) this.mudarRascunho({ chave });
    const fotos = d.photos.map((f) => f.id);
    try {
      const r = await firstValueFrom(
        this.api.publicar(
          {
            title: d.title,
            change: d.change || undefined,
            description: d.description,
            nicho: d.nicho,
            location: d.location,
            tags: d.tags,
            photos: d.photos.map((f) => f.imageId!),
            items: d.items.map((it) => {
              const p = this.produto(it);
              const a = it.acquisition;
              const pinIdx = it.pin ? fotos.indexOf(it.pin.photoId) : -1;
              return {
                productId: p && !p.id.startsWith(LOCAL) ? p.id : undefined,
                name: it.short || p?.name || '',
                category: it.category,
                acquisition: {
                  origin: a.origin,
                  store: a.storeId ? this.storeMap().get(a.storeId)?.name : undefined,
                  date: a.date ? a.date.slice(0, 7) : undefined,
                  condition: a.condition || undefined,
                  amount: a.amount,
                  currency: a.currency,
                  rate: a.rate,
                  freight: a.freight,
                  taxes: a.taxes,
                },
                pin:
                  it.pin && pinIdx >= 0 ? { photo: pinIdx, x: it.pin.x, y: it.pin.y } : undefined,
              };
            }),
          },
          chave,
        ),
      );
      this.absorverVersoes([r]);
      this.feedIds.update((l) => [r.id, ...l.filter((id) => this.version(id)?.userId !== me.id)]);
      this.apagarRascunho();
      return this.version(r.id);
    } catch (e) {
      this.ui.toast(
        (e as HttpErrorResponse).status === 0
          ? 'Sem ligação. O rascunho está guardado; tenta publicar quando a rede voltar.'
          : (mensagem(e) ?? 'Não foi possível publicar. Tenta de novo.'),
      );
      return undefined;
    }
  }

  // ── Administração do catálogo (nunca mexe em preços nem aquisições) ────
  private readonly pecasPorProduto = signal<Record<string, number>>({});
  async carregarAdmin(): Promise<void> {
    await this.carregar();
    if (this.me()?.role !== 'admin') return;
    const [produtos, denuncias, registo] = await Promise.all([
      this.pedir(this.api.adminProdutos()),
      this.pedir(this.api.adminDenuncias()),
      this.pedir(this.api.adminRegisto()),
    ]);
    if (produtos)
      this.pecasPorProduto.set(
        Object.fromEntries(produtos.itens.map((x) => [x.produto.id, x.pecas])),
      );
    if (denuncias) this.absorverUsers(denuncias.itens.map((r) => r.reporter));
    if (registo) this.absorverUsers(registo.itens.map((a) => a.admin));
    this.s.update((s) => ({
      ...s,
      products: produtos
        ? juntar(
            s.products,
            produtos.itens.map(({ produto: x }) => ({
              id: x.id,
              name: x.name,
              brand: x.brand ?? '',
              category: (x.category ?? 'Outro') as Categoria,
              status: x.status as Product['status'],
              mergedInto: x.mergedInto,
              createdAt: x.createdAt,
            })),
          )
        : s.products,
      reports: denuncias
        ? denuncias.itens.map((r) => ({
            id: r.id,
            target: (r.target === 'comentario' ? 'comentário' : r.target) as AlvoDenuncia,
            targetId: r.targetId,
            label: `${r.target === 'comentario' ? 'Comentário' : r.target === 'setup' ? 'Setup' : 'Utilizador'}: ${r.reason}`,
            link: '',
            reason: r.reason,
            details: r.details,
            reporterId: r.reporter.id,
            createdAt: r.createdAt,
            status: r.status as 'aberta' | 'resolvida' | 'ignorada',
          }))
        : s.reports,
      audit: registo
        ? registo.itens.map((a) => ({
            id: a.id,
            userId: a.admin.id,
            text: a.text,
            createdAt: a.createdAt,
          }))
        : s.audit,
    }));
  }
  confirmarProduto(p: Product): void {
    const antes = this.s();
    this.mudar((s) => ({
      ...s,
      products: s.products.map((x) => (x.id === p.id ? { ...x, status: 'confirmado' } : x)),
    }));
    this.tentar(this.api.adminConfirmar(p.id), antes).then((ok) => void (ok && this.carregarAdmin()));
  }
  editarProduto(p: Product, dados: Pick<Product, 'brand' | 'category'>): void {
    const antes = this.s();
    this.mudar((s) => ({
      ...s,
      products: s.products.map((x) => (x.id === p.id ? { ...x, ...dados } : x)),
    }));
    this.tentar(this.api.adminEditar(p.id, dados.brand, dados.category), antes).then(
      (ok) => void (ok && this.carregarAdmin()),
    );
  }
  fundirProdutos(duplicado: Product, destino: Product): void {
    const antes = this.s();
    this.mudar((s) => ({
      ...s,
      products: s.products.map((x) =>
        x.id === duplicado.id ? { ...x, status: 'fundido', mergedInto: destino.id } : x,
      ),
    }));
    this.tentar(this.api.adminFundir(duplicado.id, destino.id), antes).then(
      (ok) => void (ok && this.carregarAdmin()),
    );
  }
  fecharDenuncia(id: string, status: 'resolvida' | 'ignorada', remover = false): void {
    const antes = this.s();
    this.mudar((s) => ({
      ...s,
      reports: s.reports.map((x) => (x.id === id ? { ...x, status } : x)),
    }));
    this.tentar(this.api.adminFecharDenuncia(id, status, remover), antes).then(
      (ok) => void (ok && this.carregarAdmin()),
    );
  }
}

/** Junta listas por id; `fundir` decide o que fica quando o id já existe (por omissão, o novo). */
function juntar<T extends { id: string }>(
  antigos: T[],
  novos: T[],
  fundir: (antigo: T, novo: T) => T = (_, n) => n,
): T[] {
  const m = new Map(antigos.map((x) => [x.id, x]));
  for (const n of novos) {
    const a = m.get(n.id);
    m.set(n.id, a ? fundir(a, n) : n);
  }
  return [...m.values()];
}

function avatar(n: number): User['avatar'] {
  return Math.min(4, Math.max(1, n || 1)) as User['avatar'];
}

/** Utilizador ainda não carregado (a tela não rebenta enquanto a API responde). */
function desconhecido(id: string): User {
  return {
    id,
    handle: '',
    name: '',
    email: '',
    bio: '',
    location: '',
    avatar: 1,
    role: 'utilizador',
    baseFollowers: 0,
    baseHelpful: 0,
    emailPrefs: { conversa: true, reacoes: false, resumo: true },
  };
}

/** Primeira mensagem de erro de um problem+json, se houver. */
function mensagem(e: unknown): string | undefined {
  const b = (e as HttpErrorResponse)?.error;
  if (!b || typeof b !== 'object') return undefined;
  const primeiro = b.errors
    ? (Object.values(b.errors)[0] as string[] | undefined)?.[0]
    : undefined;
  return primeiro ?? b.detail;
}

/** Erros de validação por campo, para os formulários. `geral` quando não há campo. */
function erros(e: unknown): Record<string, string> {
  const r = e as HttpErrorResponse;
  if (r.status === 0) return { geral: 'Sem ligação. Tenta de novo.' };
  const b = r.error;
  if (b?.errors)
    return Object.fromEntries(
      Object.entries(b.errors as Record<string, string[]>).map(([k, v]) => [k, v[0]]),
    );
  return { geral: b?.detail ?? 'Algo correu mal. Tenta de novo.' };
}
