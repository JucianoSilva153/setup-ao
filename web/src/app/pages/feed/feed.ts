import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Params, Router, RouterLink } from '@angular/router';
import { kzCurto, plural, semAcentos, total } from '../../core/format';
import { CATEGORIAS, GRUPOS_ORIGEM, NICHOS, SetupVersion, grupoOrigem } from '../../core/models';
import { Store } from '../../core/store';
import { Icon } from '../../shared/icon';
import { SetupCard } from '../../shared/setup-card';
import { Avatar, FollowButton, Sheet } from '../../shared/ui-parts';

const MAX = 2_000_000;
const PASSO = 50_000;
const PAGINA = 6;
const ORDENS = {
  recentes: 'Mais recentes',
  reagidos: 'Mais reagidos',
  guardados: 'Mais guardados',
} as const;
type Ordem = keyof typeof ORDENS;

@Component({
  selector: 'sa-feed',
  imports: [NgTemplateOutlet, RouterLink, Icon, SetupCard, Avatar, FollowButton, Sheet],
  templateUrl: './feed.html',
  styleUrl: './feed.css',
})
export class Feed {
  protected readonly store = inject(Store);
  private readonly router = inject(Router);
  protected readonly nichos = NICHOS;
  protected readonly grupos = GRUPOS_ORIGEM;
  protected readonly categorias = CATEGORIAS;
  protected readonly ordens = Object.entries(ORDENS) as [Ordem, string][];
  protected readonly MAX = MAX;
  protected readonly PASSO = PASSO;
  protected readonly curto = kzCurto;

  // Filtros no endereço: dá para partilhar, voltar atrás e renderizar no servidor.
  readonly q = input<string>();
  readonly nicho = input<string>();
  readonly min = input<string>();
  readonly max = input<string>();
  readonly origem = input<string>();
  readonly peca = input<string>();
  readonly cidade = input<string>();
  readonly ordem = input<string>();

  protected readonly folha = signal(false);
  protected readonly termo = linkedSignal(() => this.q() ?? '');
  protected readonly minN = linkedSignal(() => Math.min(Number(this.min()) || 0, MAX));
  protected readonly maxN = linkedSignal(() => Math.min(Number(this.max()) || MAX, MAX));
  protected readonly origens = computed(() => (this.origem() ?? '').split(',').filter(Boolean));
  protected readonly pecas = computed(() => (this.peca() ?? '').split(',').filter(Boolean));
  protected readonly ordemAtual = computed<Ordem>(() =>
    this.ordem() && this.ordem()! in ORDENS ? (this.ordem() as Ordem) : 'recentes',
  );
  protected readonly cidades = computed(() =>
    [
      ...new Set(
        this.store
          .recentes()
          .map((v) => cidadeDe(v))
          .filter(Boolean),
      ),
    ].sort(),
  );

  private readonly semNicho = computed(() => {
    const termo = semAcentos((this.q() ?? '').trim());
    const min = Number(this.min()) || 0;
    const max = Number(this.max()) || Infinity;
    return this.store.recentes().filter((v) => {
      const t = total(v.items);
      if (t < min || t > max) return false;
      if (this.cidade() && cidadeDe(v) !== this.cidade()) return false;
      if (
        this.origens().length &&
        !v.items.some((i) => this.origens().includes(grupoOrigem(i.acquisition.origin)))
      )
        return false;
      // Combinável: o setup tem de ter todas as categorias pedidas.
      if (!this.pecas().every((c) => v.items.some((i) => i.category === c))) return false;
      return !termo || this.texto(v).includes(termo);
    });
  });
  protected readonly resultados = computed(() => {
    const l = this.semNicho().filter((v) => !this.nicho() || v.nicho === this.nicho());
    const por = this.ordemAtual();
    if (por === 'reagidos')
      return [...l].sort((a, b) => this.store.reacoes(b) - this.store.reacoes(a));
    if (por === 'guardados')
      return [...l].sort((a, b) => this.store.guardados(b) - this.store.guardados(a));
    return l;
  });
  protected readonly limite = linkedSignal({
    source: () =>
      [
        this.q(),
        this.nicho(),
        this.min(),
        this.max(),
        this.origem(),
        this.peca(),
        this.cidade(),
        this.ordem(),
      ].join('|'),
    computation: () => PAGINA,
  });
  protected readonly visiveis = computed(() => this.resultados().slice(0, this.limite()));
  protected readonly aCarregar = signal(false);
  protected readonly contagem = computed(() => plural(this.resultados().length, 'setup', 'setups'));
  protected readonly porVer = computed(() => this.store.novidades().filter((n) => n.nova).length);

  protected readonly ativos = computed(() => {
    const a: { texto: string; mono?: boolean; limpar: Params }[] = [];
    if (this.q()) a.push({ texto: `«${this.q()}»`, limpar: { q: null } });
    if (this.nicho()) a.push({ texto: this.nicho()!, limpar: { nicho: null } });
    if (this.min() || this.max()) {
      a.push({
        texto: `${kzCurto(Number(this.min()) || 0)} – ${this.max() ? kzCurto(Number(this.max())) : 'sem limite'} Kz`,
        mono: true,
        limpar: { min: null, max: null },
      });
    }
    if (this.cidade()) a.push({ texto: this.cidade()!, limpar: { cidade: null } });
    for (const o of this.origens())
      a.push({ texto: o, limpar: { origem: lista(this.origens().filter((x) => x !== o)) } });
    for (const p of this.pecas())
      a.push({
        texto: `Com ${p.toLowerCase()}`,
        limpar: { peca: lista(this.pecas().filter((x) => x !== p)) },
      });
    return a;
  });

  private texto(v: SetupVersion): string {
    const u = this.store.user(v.userId);
    return semAcentos(
      [
        v.title,
        v.description,
        v.nicho,
        v.location,
        ...v.tags,
        `@${u.handle}`,
        u.name,
        ...v.items.flatMap((i) => [
          this.store.nome(i),
          i.short,
          i.category,
          this.store.produto(i)?.brand ?? '',
          this.store.loja(i),
        ]),
      ].join(' '),
    );
  }
  protected contaNicho(n: string | null): number {
    return n ? this.semNicho().filter((v) => v.nicho === n).length : this.semNicho().length;
  }

  protected filtrar(queryParams: Params): void {
    this.router.navigate(['/'], { queryParams, queryParamsHandling: 'merge', replaceUrl: true });
  }
  protected limpar(): void {
    this.router.navigate(['/'], { queryParams: { ordem: this.ordem() } });
  }
  protected alternar(campo: 'origem' | 'peca', valor: string): void {
    const atual = campo === 'origem' ? this.origens() : this.pecas();
    this.filtrar({
      [campo]: lista(atual.includes(valor) ? atual.filter((x) => x !== valor) : [...atual, valor]),
    });
  }
  protected arrastar(qual: 'min' | 'max', v: string): void {
    const n = Number(v);
    if (qual === 'min') this.minN.set(Math.min(n, this.maxN() - PASSO));
    else this.maxN.set(Math.max(n, this.minN() + PASSO));
  }
  protected aplicarOrcamento(): void {
    this.filtrar({ min: this.minN() || null, max: this.maxN() >= MAX ? null : this.maxN() });
  }
  protected pesquisar(e: Event): void {
    e.preventDefault();
    this.filtrar({ q: this.termo().trim() || null });
  }
  protected carregarMais(): void {
    this.aCarregar.set(true);
    setTimeout(() => {
      this.limite.update((n) => n + PAGINA);
      this.aCarregar.set(false);
    }, 600);
  }
}

const lista = (l: string[]) => l.join(',') || null;
/** "Talatona, Luanda" → "Luanda". */
const cidadeDe = (v: SetupVersion) => v.location.split(',').at(-1)!.trim();
