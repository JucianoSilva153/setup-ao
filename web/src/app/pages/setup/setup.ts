import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { diferencas } from '../../core/diff';
import {
  delta,
  haQuanto,
  kz,
  kzCurto,
  mesAno,
  milhares,
  total,
  valorOriginal,
  totalItem,
} from '../../core/format';
import { CATEGORIAS, Categoria, GRUPOS_ORIGEM, Item, grupoOrigem } from '../../core/models';
import { Store } from '../../core/store';
import { Ui } from '../../core/ui';
import { Icon } from '../../shared/icon';
import { CostBar, fatiasCusto } from '../../shared/setup-card';
import { Avatar, FollowButton, SetupPhoto, Sheet } from '../../shared/ui-parts';
import { Conversa } from '../conversa/conversa';
import { NaoEncontrado } from '../nao-encontrado/nao-encontrado';

@Component({
  selector: 'sa-setup-page',
  imports: [
    NgTemplateOutlet,
    RouterLink,
    Icon,
    Avatar,
    FollowButton,
    SetupPhoto,
    Sheet,
    CostBar,
    Conversa,
    NaoEncontrado,
  ],
  templateUrl: './setup.html',
  styleUrl: './setup.css',
})
export class SetupPage {
  protected readonly store = inject(Store);
  protected readonly ui = inject(Ui);
  private readonly router = inject(Router);
  protected readonly kz = kz;
  protected readonly milhares = milhares;
  protected readonly original = valorOriginal;
  protected readonly mesAno = mesAno;
  protected readonly haQuanto = haQuanto;
  protected readonly totalItem = totalItem;
  protected readonly curto = kzCurto;
  protected readonly delta = delta;

  readonly handle = input.required<string>();
  readonly versao = input<string>();

  protected readonly user = computed(() => this.store.userPorHandle(this.handle()));
  protected readonly versoes = computed(() =>
    this.user() ? this.store.versoes(this.user()!.id) : [],
  );
  protected readonly v = computed(() => {
    const n = this.versao();
    return n ? this.versoes().find((x) => `v${x.n}` === n) : this.versoes().at(-1);
  });
  protected readonly recente = computed(() => this.versoes().at(-1));
  protected readonly meu = computed(() => this.user()?.id === this.store.me()?.id);
  protected readonly total = computed(() => total(this.v()?.items ?? []));
  protected readonly anterior = computed(() =>
    this.versoes()
      .filter((x) => x.n < (this.v()?.n ?? 0))
      .at(-1),
  );
  protected readonly difTotal = computed(() =>
    this.anterior() ? this.total() - total(this.anterior()!.items) : null,
  );

  protected readonly fotoIdx = linkedSignal({ source: () => this.v()?.id, computation: () => 0 });
  protected readonly foto = computed(() => this.v()?.photos[this.fotoIdx()]);
  protected readonly aberta = linkedSignal<string | undefined, string | null>({
    source: () => this.v()?.id,
    computation: () => this.v()?.items.find((i) => i.pin)?.id ?? null,
  });
  protected readonly marcadas = computed(() =>
    this.numeradas().filter((x) => x.item.pin?.photoId === this.foto()?.id),
  );
  protected readonly categoria = linkedSignal<string | undefined, Categoria | null>({
    source: () => this.v()?.id,
    computation: () => null,
  });
  protected readonly categorias = computed(() =>
    CATEGORIAS.filter((c) => this.v()?.items.some((i) => i.category === c)),
  );
  protected readonly numeradas = computed(() =>
    (this.v()?.items ?? []).map((item, i) => ({ item, n: String(i + 1).padStart(2, '0') })),
  );
  protected readonly linhas = computed(() =>
    this.numeradas().filter((x) => !this.categoria() || x.item.category === this.categoria()),
  );
  /** Peças que não existiam na versão anterior. */
  protected readonly novas = computed(() => {
    const ant = this.anterior();
    return new Set(ant ? diferencas(ant, this.v()!).entrou.map((i) => i.id) : []);
  });

  protected readonly fatias = computed(() => (this.v() ? fatiasCusto(this.v()!) : []));
  protected readonly origens = computed(() => {
    const itens = this.v()?.items ?? [];
    return GRUPOS_ORIGEM.map((g) => ({
      nome: g,
      n: itens.filter((i) => grupoOrigem(i.acquisition.origin) === g).length,
    }))
      .filter((o) => o.n)
      .sort((a, b) => b.n - a.n)
      .map((o) => ({ ...o, pct: (o.n / itens.length) * 100 }));
  });
  protected readonly historico = computed(() =>
    this.versoes().map((x, i, l) => {
      const d = diferencas(l[i - 1], x);
      return {
        v: x,
        total: total(x.items),
        etiquetas:
          i === 0
            ? x.items.slice(0, 3).map((p) => p.short.toLowerCase())
            : [
                ...d.entrou.map((p) => `+ ${p.short.toLowerCase()}`),
                ...d.saiu.map((p) => `− ${p.short.toLowerCase()}`),
              ],
      };
    }),
  );
  protected readonly social = computed(() => (this.v() ? this.store.provaSocial(this.v()!) : null));
  protected readonly opcoes = signal(false);

  constructor() {
    const titulo = inject(Title);
    const meta = inject(Meta);
    effect(() => {
      const v = this.v();
      const u = this.user();
      if (!v || !u) return titulo.setTitle('Página não encontrada · setups.ao');
      titulo.setTitle(`${v.title}, de @${u.handle} · setups.ao`);
      const resumo = `${v.items.length} peças, ${kz(this.total())}. ${v.description}`;
      meta.updateTag({ name: 'description', content: resumo });
      meta.updateTag({ property: 'og:title', content: v.title });
      meta.updateTag({ property: 'og:description', content: resumo });
    });
    effect(() => {
      if (this.user() && this.v()?.id === this.recente()?.id)
        this.store.marcarVisto(this.user()!.id);
    });
  }

  protected ver(item: Item): void {
    const i = this.v()!.photos.findIndex((f) => f.id === item.pin?.photoId);
    if (i >= 0) this.fotoIdx.set(i);
    this.aberta.set(this.aberta() === item.id ? null : item.id);
  }
  protected ir(id: string): void {
    document.getElementById(id)?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }
  protected ligacao(n: number) {
    return ['/', this.handle(), ...(n === this.recente()?.n ? [] : [`v${n}`])];
  }
  protected voltar(): void {
    if (history.length > 1) history.back();
    else this.router.navigate(['/']);
  }
  protected partilhar(): void {
    this.opcoes.set(false);
    this.ui.partilhar(this.v()!.title, `/${this.handle()}/v${this.v()!.n}`);
  }
  protected denunciar(): void {
    this.opcoes.set(false);
    if (!this.store.exigeSessao('Entra para denunciar.')) return;
    const v = this.v()!;
    this.ui.denuncia.set({
      target: 'setup',
      targetId: v.id,
      label: `Setup de @${this.handle()}, v${v.n}`,
      link: `/${this.handle()}/v${v.n}`,
    });
  }
}
