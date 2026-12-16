import { Injectable, computed, inject, signal } from '@angular/core';
import {
  AlvoDenuncia,
  Comment,
  Draft,
  Item,
  Notification,
  Product,
  SetupVersion,
  State,
  TipoReacao,
  User,
} from './models';
import { estadoInicial } from './mock-data';
import { total } from './format';
import { Ui } from './ui';

const CHAVE = 'sa-mock-v1';
const agora = () => new Date().toISOString();
const novoId = () => Math.random().toString(36).slice(2, 10);

export interface Pergunta {
  comment: Comment;
  version: SetupVersion;
  respostas: Comment[];
  tema: string;
}

/**
 * Dados mockados em memória, guardados no browser (localStorage).
 * É a única porta de acesso a dados: quando houver API, troca-se o interior destes métodos.
 */
@Injectable({ providedIn: 'root' })
export class Store {
  private readonly ui = inject(Ui);
  private readonly s = signal<State>(estadoInicial());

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

  /** Só a versão mais recente de cada setup (regra do feed). */
  readonly recentes = computed(() =>
    [...this.porUtilizador().values()]
      .map((l) => l[l.length - 1])
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );

  user(id: string): User {
    return this.userMap().get(id) ?? this.s().users[0];
  }
  userPorHandle(h: string) {
    return this.s().users.find((u) => u.handle === h);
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

  /** Prova social: primeiro quem eu sigo. `total` inclui toda a gente que reagiu. */
  provaSocial(v: SetupVersion): { users: User[]; seguidos: User[]; total: number } {
    const ids = [
      ...new Set(
        this.s()
          .reactions.filter((r) => r.versionId === v.id && r.userId !== this.s().meId)
          .map((r) => r.userId),
      ),
    ];
    const seguidos = ids.filter((id) => this.sigo(id));
    const users = [...seguidos, ...ids.filter((id) => !seguidos.includes(id))].map((id) =>
      this.user(id),
    );
    return {
      users,
      seguidos: seguidos.map((id) => this.user(id)),
      total: v.base.gosto + v.base.inspirador + ids.length,
    };
  }

  sigo(userId: string): boolean {
    return this.s().follows.some((f) => f.from === this.s().meId && f.to === userId);
  }
  seguidores(userId: string): number {
    return this.user(userId).baseFollowers + this.s().follows.filter((f) => f.to === userId).length;
  }
  readonly aSeguir = computed(() =>
    this.s()
      .follows.filter((f) => f.from === this.s().meId)
      .map((f) => this.user(f.to)),
  );

  /** Versões mais recentes de quem sigo, com as novas primeiro (last_seen_at da proposta da Fase 4). */
  readonly novidades = computed(() =>
    this.s()
      .follows.filter((f) => f.from === this.s().meId)
      .flatMap((f) => {
        const v = this.atual(f.to);
        return v ? [{ user: this.user(f.to), version: v, nova: v.createdAt > f.lastSeenAt }] : [];
      })
      .sort(
        (a, b) =>
          Number(b.nova) - Number(a.nova) || b.version.createdAt.localeCompare(a.version.createdAt),
      ),
  );
  readonly sugestoes = computed(() =>
    this.recentes()
      .map((v) => this.user(v.userId))
      .filter((u) => u.id !== this.s().meId && !this.sigo(u.id))
      .slice(0, 3),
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
    return this.s().comments.filter((c) => c.versionId === versionId && !c.deletedAt).length;
  }
  comentarioDestaque(versionId: string): Comment | undefined {
    return this.topo(versionId).find((c) => !c.deletedAt);
  }
  readonly perguntas = computed<Pergunta[]>(() =>
    this.s()
      .comments.filter((c) => !c.parentId && !c.deletedAt)
      .flatMap((comment) => {
        const version = this.version(comment.versionId);
        if (!version) return [];
        const tema = version.items.find((i) => i.id === comment.itemId)?.category ?? 'Geral';
        return [
          {
            comment,
            version,
            respostas: this.respostas(comment).filter((r) => !r.deletedAt),
            tema,
          },
        ];
      })
      .sort((a, b) => b.comment.createdAt.localeCompare(a.comment.createdAt)),
  );
  readonly perguntasAbertas = computed(() =>
    this.perguntas().filter((p) => !p.comment.helpfulReplyId),
  );
  respostasUteis(userId: string): number {
    const uteis = new Set(
      this.s()
        .comments.map((c) => c.helpfulReplyId)
        .filter(Boolean),
    );
    return (
      this.user(userId).baseHelpful +
      this.s().comments.filter((c) => c.userId === userId && uteis.has(c.id) && !c.deletedAt).length
    );
  }

  // Coleções e notificações
  readonly minhasColecoes = computed(() =>
    this.s().collections.filter((c) => c.userId === this.s().meId),
  );
  readonly meusGuardados = computed(() =>
    this.s()
      .bookmarks.filter((b) => b.userId === this.s().meId)
      .map((b) => b.versionId)
      .reverse(),
  );
  readonly minhasNotificacoes = computed(() =>
    this.s()
      .notifications.filter((n) => n.userId === this.s().meId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );
  readonly porLer = computed(() => this.minhasNotificacoes().filter((n) => !n.readAt).length);
  readonly rascunho = computed<Draft | undefined>(() => this.s().drafts[this.s().meId ?? '']);

  /** O que a comunidade sabe sobre um produto: setups atuais com ele e faixa de preços de todas as versões. */
  sobreProduto(productId: string) {
    const setups = this.recentes().filter((v) => v.items.some((i) => i.productId === productId));
    const precos = this.s()
      .versions.flatMap((v) => v.items)
      .filter((i) => i.productId === productId)
      .map((i) => total([i]))
      .filter((x) => x > 0);
    return {
      setups: setups.length,
      donos: setups.map((v) => this.user(v.userId)),
      min: precos.length ? Math.min(...precos) : 0,
      max: precos.length ? Math.max(...precos) : 0,
    };
  }
  itensDoProduto(productId: string): number {
    return this.s()
      .versions.flatMap((v) => v.items)
      .filter((i) => i.productId === productId).length;
  }
  citacoesLoja(nome: string): number {
    const st = this.s().stores.find((x) => x.name.toLowerCase() === nome.trim().toLowerCase());
    return st
      ? this.recentes().filter((v) => v.items.some((i) => i.acquisition.storeId === st.id)).length
      : 0;
  }

  // ── Persistência (só no browser) ───────────────────────────────────────
  carregar(): void {
    try {
      const raw = localStorage.getItem(CHAVE);
      if (raw) this.s.set(JSON.parse(raw) as State);
    } catch {
      /* dados ilegíveis: fica o estado inicial */
    }
  }
  private mudar(fn: (s: State) => State): void {
    this.s.update(fn);
    try {
      localStorage.setItem(CHAVE, JSON.stringify(this.s()));
    } catch {
      this.ui.toast(
        'O browser ficou sem espaço. As últimas alterações perdem-se ao fechar a página.',
      );
    }
  }
  repor(): void {
    this.mudar(() => estadoInicial());
  }

  // ── Sessão ─────────────────────────────────────────────────────────────
  /** Devolve true se há sessão; senão pede para entrar. */
  exigeSessao(motivo: string): boolean {
    if (this.s().meId) return true;
    this.ui.pedirSessao.set(motivo);
    return false;
  }
  entrarComo(userId: string): void {
    this.mudar((s) => ({ ...s, meId: userId }));
  }
  entrar(email: string): boolean {
    const u = this.s().users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (u) this.entrarComo(u.id);
    return !!u;
  }
  sair(): void {
    this.mudar((s) => ({ ...s, meId: null }));
  }
  registar(name: string, handle: string, email: string): void {
    const u: User = {
      id: `u-${novoId()}`,
      handle,
      name,
      email,
      bio: '',
      location: '',
      avatar: 3,
      role: 'utilizador',
      baseFollowers: 0,
      baseHelpful: 0,
      emailPrefs: { conversa: true, reacoes: false, resumo: true },
    };
    this.mudar((s) => ({ ...s, users: [...s.users, u], meId: u.id }));
  }
  atualizarPerfil(dados: Partial<User>): void {
    this.mudar((s) => ({
      ...s,
      users: s.users.map((u) => (u.id === s.meId ? { ...u, ...dados } : u)),
    }));
  }

  // ── Ações sociais ──────────────────────────────────────────────────────
  private notificar(
    s: State,
    n: Omit<Notification, 'id' | 'createdAt' | 'actorId'>,
  ): Notification[] {
    if (!s.meId || n.userId === s.meId) return s.notifications;
    return [...s.notifications, { ...n, id: novoId(), actorId: s.meId, createdAt: agora() }];
  }
  private link(v: SetupVersion): string {
    return `/${this.user(v.userId).handle}/v${v.n}`;
  }

  reagir(v: SetupVersion, type: TipoReacao): void {
    if (!this.exigeSessao('Entra para reagir a este setup.')) return;
    const on = this.reagiu(v.id, type);
    this.mudar((s) => ({
      ...s,
      reactions: on
        ? s.reactions.filter(
            (r) => !(r.versionId === v.id && r.userId === s.meId && r.type === type),
          )
        : [...s.reactions, { versionId: v.id, userId: s.meId!, type }],
      notifications: on
        ? s.notifications
        : this.notificar(s, {
            userId: v.userId,
            type: 'reacao',
            link: this.link(v),
            text: type === 'gosto' ? `gostou da tua v${v.n}` : `achou a tua v${v.n} inspiradora`,
          }),
    }));
  }
  alternarSeguir(u: User): void {
    if (!this.exigeSessao(`Entra para seguir @${u.handle}.`)) return;
    const on = this.sigo(u.id);
    this.mudar((s) => ({
      ...s,
      follows: on
        ? s.follows.filter((f) => !(f.from === s.meId && f.to === u.id))
        : [...s.follows, { from: s.meId!, to: u.id, lastSeenAt: agora() }],
      notifications: on
        ? s.notifications
        : this.notificar(s, {
            userId: u.id,
            type: 'seguidor',
            text: 'começou a seguir-te',
            link: `/perfil/${this.me()?.handle}`,
          }),
    }));
  }
  marcarVisto(userId: string): void {
    const f = this.s().follows.find((x) => x.from === this.s().meId && x.to === userId);
    const v = this.atual(userId);
    if (!f || !v || f.lastSeenAt >= v.createdAt) return;
    this.mudar((s) => ({
      ...s,
      follows: s.follows.map((x) => (x === f ? { ...x, lastSeenAt: agora() } : x)),
    }));
  }

  // ── Guardar ────────────────────────────────────────────────────────────
  alternarGuardar(v: SetupVersion): void {
    if (!this.exigeSessao('Entra para guardar setups.')) return;
    if (this.guardei(v.id)) {
      // Tirar dos guardados também tira das coleções; o "Repor" devolve tudo como estava.
      const { bookmarks, collections } = this.s();
      this.mudar((s) => ({
        ...s,
        bookmarks: s.bookmarks.filter((b) => !(b.versionId === v.id && b.userId === s.meId)),
        collections: s.collections.map((c) =>
          c.userId === s.meId ? { ...c, versionIds: c.versionIds.filter((x) => x !== v.id) } : c,
        ),
      }));
      const n = collections.filter(
        (c) => c.userId === this.s().meId && c.versionIds.includes(v.id),
      ).length;
      this.ui.toast(
        n
          ? `Removido dos guardados e de ${n === 1 ? '1 coleção' : `${n} coleções`}`
          : 'Removido dos guardados',
        'Repor',
        () => this.mudar((s) => ({ ...s, bookmarks, collections })),
      );
    } else {
      this.guardar(v.id);
      this.ui.toast(`Guardaste a v${v.n}`, 'Pôr numa coleção', () =>
        this.ui.guardarVersao.set(v.id),
      );
    }
  }
  private guardar(versionId: string): void {
    if (this.guardei(versionId)) return;
    this.mudar((s) => ({ ...s, bookmarks: [...s.bookmarks, { versionId, userId: s.meId! }] }));
  }
  alternarNaColecao(colId: string, versionId: string): void {
    this.guardar(versionId);
    this.mudar((s) => ({
      ...s,
      collections: s.collections.map((c) =>
        c.id !== colId
          ? c
          : {
              ...c,
              versionIds: c.versionIds.includes(versionId)
                ? c.versionIds.filter((x) => x !== versionId)
                : [...c.versionIds, versionId],
            },
      ),
    }));
  }
  criarColecao(name: string, versionId?: string): void {
    if (versionId) this.guardar(versionId);
    this.mudar((s) => ({
      ...s,
      collections: [
        ...s.collections,
        { id: novoId(), userId: s.meId!, name, versionIds: versionId ? [versionId] : [] },
      ],
    }));
  }
  renomearColecao(id: string, name: string): void {
    this.mudar((s) => ({
      ...s,
      collections: s.collections.map((c) => (c.id === id ? { ...c, name } : c)),
    }));
  }
  apagarColecao(id: string): void {
    this.mudar((s) => ({ ...s, collections: s.collections.filter((c) => c.id !== id) }));
  }

  // ── Conversa ───────────────────────────────────────────────────────────
  comentar(v: SetupVersion, body: string, o: { parentId?: string; itemId?: string } = {}): void {
    if (!this.exigeSessao('Entra para perguntar ou responder.')) return;
    const pai = this.s().comments.find((c) => c.id === o.parentId);
    const c: Comment = {
      id: novoId(),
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
    this.mudar((s) => ({
      ...s,
      comments: [...s.comments, c],
      notifications: this.notificar(s, {
        userId: pai ? pai.userId : v.userId,
        type: pai ? 'resposta' : 'comentario',
        link: this.link(v),
        fragment: `c-${pai?.id ?? c.id}`,
        text: pai ? 'respondeu ao teu comentário' : `comentou a tua v${v.n}`,
      }),
    }));
  }
  private mudarComentario(id: string, fn: (c: Comment, me: string) => Comment): void {
    this.mudar((s) => ({
      ...s,
      comments: s.comments.map((c) => (c.id === id ? fn(c, s.meId!) : c)),
    }));
  }
  gostarComentario(c: Comment): void {
    if (!this.exigeSessao('Entra para gostar de comentários.')) return;
    this.mudarComentario(c.id, (x, me) => ({
      ...x,
      likes: x.likes.includes(me) ? x.likes.filter((i) => i !== me) : [...x.likes, me],
    }));
  }
  queroSaber(c: Comment): void {
    if (!this.exigeSessao('Entra para seguir esta pergunta.')) return;
    this.mudarComentario(c.id, (x, me) => ({
      ...x,
      followers: x.followers.includes(me)
        ? x.followers.filter((i) => i !== me)
        : [...x.followers, me],
    }));
  }
  /** Só quem perguntou marca; uma resposta útil por pergunta. */
  marcarUtil(pergunta: Comment, resposta: Comment): void {
    if (pergunta.userId !== this.s().meId) return;
    const on = pergunta.helpfulReplyId === resposta.id;
    const v = this.version(pergunta.versionId)!;
    this.mudar((s) => ({
      ...s,
      comments: s.comments.map((c) =>
        c.id === pergunta.id ? { ...c, helpfulReplyId: on ? undefined : resposta.id } : c,
      ),
      notifications: on
        ? s.notifications
        : this.notificar(s, {
            userId: resposta.userId,
            type: 'util',
            text: 'marcou a tua resposta como útil',
            link: this.link(v),
            fragment: `c-${pergunta.id}`,
          }),
    }));
  }
  apagarComentario(c: Comment): void {
    this.mudarComentario(c.id, (x) => ({ ...x, deletedAt: agora() }));
  }
  denunciar(
    target: AlvoDenuncia,
    targetId: string,
    label: string,
    link: string,
    reason: string,
    details: string,
  ): void {
    this.mudar((s) => ({
      ...s,
      reports: [
        {
          id: novoId(),
          target,
          targetId,
          label,
          link,
          reason,
          details,
          reporterId: s.meId!,
          createdAt: agora(),
          status: 'aberta',
        },
        ...s.reports,
      ],
    }));
  }

  // ── Notificações ───────────────────────────────────────────────────────
  lerNotificacao(id: string): void {
    this.mudar((s) => ({
      ...s,
      notifications: s.notifications.map((n) =>
        n.id === id && !n.readAt ? { ...n, readAt: agora() } : n,
      ),
    }));
  }
  lerTodas(): void {
    this.mudar((s) => ({
      ...s,
      notifications: s.notifications.map((n) =>
        n.userId === s.meId && !n.readAt ? { ...n, readAt: agora() } : n,
      ),
    }));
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
  /** Encontra a loja pelo nome ou regista uma nova. */
  lojaPorNome(nome: string): string | undefined {
    const name = nome.trim();
    if (!name) return undefined;
    const st = this.s().stores.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (st) return st.id;
    const id = novoId();
    this.mudar((s) => ({ ...s, stores: [...s.stores, { id, name }] }));
    return id;
  }
  criarProduto(name: string, category: Product['category']): string {
    const id = novoId();
    this.mudar((s) => ({
      ...s,
      products: [
        ...s.products,
        { id, name: name.trim(), brand: '', category, status: 'pendente', createdAt: agora() },
      ],
    }));
    return id;
  }
  publicar(): SetupVersion | undefined {
    const d = this.rascunho();
    const me = this.me();
    if (!d || !me) return undefined;
    const id = `${me.id}-v${d.n}-${novoId()}`;
    // IDs novos: cada versão é uma entidade completa e independente.
    const fotos = new Map(d.photos.map((f, i) => [f.id, `${id}-f${i + 1}`]));
    const v: SetupVersion = {
      id,
      userId: me.id,
      n: d.n,
      title: d.title,
      change: d.change || (d.n === 1 ? 'Primeira versão' : 'Atualização'),
      description: d.description,
      nicho: d.nicho,
      location: d.location,
      tags: d.tags,
      createdAt: agora(),
      photos: d.photos.map((f) => ({ ...f, id: fotos.get(f.id)! })),
      items: d.items.map((it, i) => ({
        ...it,
        id: `${id}-p${i + 1}`,
        pin:
          it.pin && fotos.has(it.pin.photoId)
            ? { ...it.pin, photoId: fotos.get(it.pin.photoId)! }
            : undefined,
      })),
      base: { gosto: 0, inspirador: 0, guardados: 0 },
    };
    this.mudar((s) => {
      const drafts = { ...s.drafts };
      delete drafts[me.id];
      const avisos: Notification[] = s.follows
        .filter((f) => f.to === me.id)
        .map((f) => ({
          id: novoId(),
          userId: f.from,
          actorId: me.id,
          type: 'versao',
          text: `publicou a v${v.n}: ${v.change}`,
          link: `/${me.handle}/v${v.n}`,
          createdAt: agora(),
        }));
      return {
        ...s,
        drafts,
        versions: [...s.versions, v],
        notifications: [...s.notifications, ...avisos],
      };
    });
    return v;
  }

  // ── Administração do catálogo (nunca mexe em preços nem aquisições) ────
  private registo(s: State, text: string) {
    return [{ id: novoId(), userId: s.meId!, text, createdAt: agora() }, ...s.audit];
  }
  confirmarProduto(p: Product): void {
    this.mudar((s) => ({
      ...s,
      products: s.products.map((x) => (x.id === p.id ? { ...x, status: 'confirmado' } : x)),
      audit: this.registo(s, `Confirmou «${p.name}»`),
    }));
  }
  editarProduto(p: Product, dados: Pick<Product, 'brand' | 'category'>): void {
    this.mudar((s) => ({
      ...s,
      products: s.products.map((x) => (x.id === p.id ? { ...x, ...dados } : x)),
      audit: this.registo(
        s,
        `Editou «${p.name}»: ${dados.brand || 'sem marca'}, ${dados.category}`,
      ),
    }));
  }
  fundirProdutos(duplicado: Product, destino: Product): void {
    const n = this.itensDoProduto(duplicado.id);
    const troca = (i: Item) => (i.productId === duplicado.id ? { ...i, productId: destino.id } : i);
    this.mudar((s) => ({
      ...s,
      products: s.products.map((x) =>
        x.id === duplicado.id ? { ...x, status: 'fundido', mergedInto: destino.id } : x,
      ),
      versions: s.versions.map((v) =>
        v.items.some((i) => i.productId === duplicado.id) ? { ...v, items: v.items.map(troca) } : v,
      ),
      drafts: Object.fromEntries(
        Object.entries(s.drafts).map(([k, d]) => [k, { ...d, items: d.items.map(troca) }]),
      ),
      audit: this.registo(
        s,
        `Fundiu «${duplicado.name}» em «${destino.name}» (${n} ${n === 1 ? 'peça' : 'peças'})`,
      ),
    }));
  }
  fecharDenuncia(id: string, status: 'resolvida' | 'ignorada', remover = false): void {
    this.mudar((s) => {
      const r = s.reports.find((x) => x.id === id)!;
      return {
        ...s,
        reports: s.reports.map((x) => (x.id === id ? { ...x, status } : x)),
        comments:
          remover && r.target === 'comentário'
            ? s.comments.map((c) => (c.id === r.targetId ? { ...c, deletedAt: agora() } : c))
            : s.comments,
        audit: this.registo(
          s,
          `${status === 'resolvida' ? 'Resolveu' : 'Ignorou'} a denúncia: ${r.label}`,
        ),
      };
    });
  }
}
