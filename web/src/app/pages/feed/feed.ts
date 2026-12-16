import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Params, Router, RouterLink } from '@angular/router';
import { kzCurto, plural } from '../../core/format';
import { CATEGORIAS, GRUPOS_ORIGEM, NICHOS } from '../../core/models';
import { Store } from '../../core/store';
import { Icon } from '../../shared/icon';
import { SetupCard } from '../../shared/setup-card';
import { Avatar, FollowButton, Sheet } from '../../shared/ui-parts';

const MAX = 2_000_000;
const PASSO = 50_000;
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
  protected readonly cidades = this.store.cidadesFeed;

  // A API filtra, ordena e pagina; aqui só se mostra o que veio.
  protected readonly resultados = this.store.recentes;
  protected readonly visiveis = this.store.recentes;
  protected readonly haMais = computed(() => !!this.store.feedSeguinte());
  private readonly total = computed(() => {
    const p = this.store.porNicho();
    const n = this.nicho();
    return n ? (p[n] ?? 0) : Object.values(p).reduce((a, b) => a + b, 0);
  });
  protected readonly aCarregar = signal(false);
  protected readonly contagem = computed(() =>
    plural(Math.max(this.total(), this.resultados().length), 'setup', 'setups'),
  );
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

  protected contaNicho(n: string | null): number {
    const p = this.store.porNicho();
    return n ? (p[n] ?? 0) : Object.values(p).reduce((a, b) => a + b, 0);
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
  protected async carregarMais(): Promise<void> {
    if (this.aCarregar()) return;
    this.aCarregar.set(true);
    await this.store.maisFeed();
    this.aCarregar.set(false);
  }
}

const lista = (l: string[]) => l.join(',') || null;
