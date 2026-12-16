import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { haQuanto, kz, plural, semAcentos, similaridade } from '../../core/format';
import { CATEGORIAS, Categoria, Product } from '../../core/models';
import { Store } from '../../core/store';
import { Ui } from '../../core/ui';
import { Sheet } from '../../shared/ui-parts';
import { MODO_DEMO } from '../../core/demo';

const POR_PAGINA = 5;

/** Moderação do catálogo. Nunca mostra campos para editar preços ou aquisições. */
@Component({
  selector: 'sa-admin',
  imports: [FormsModule, RouterLink, Sheet],
  styleUrl: './admin.css',
  templateUrl: 'admin.html',
})
export class Admin {
  protected readonly store = inject(Store);
  private readonly ui = inject(Ui);
  private readonly router = inject(Router);
  readonly sec = input<string>();
  protected readonly demo = MODO_DEMO;
  protected readonly aba = computed(() =>
    ['catalogo', 'denuncias', 'registo'].includes(this.sec() ?? '') ? this.sec()! : 'pendentes',
  );
  protected readonly ha = haQuanto;
  protected readonly plural = plural;
  protected readonly categorias = CATEGORIAS;

  protected readonly pendentes = computed(() =>
    this.store
      .products()
      .filter((p) => p.status === 'pendente')
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  );
  private readonly confirmados = computed(() =>
    this.store.products().filter((p) => p.status === 'confirmado'),
  );
  protected readonly seccoes = computed(() => [
    { k: 'pendentes', nome: 'Por confirmar', n: this.pendentes().length },
    { k: 'catalogo', nome: 'Catálogo', n: this.confirmados().length },
    {
      k: 'denuncias',
      nome: 'Denúncias',
      n: this.store.reports().filter((r) => r.status === 'aberta').length,
    },
    { k: 'registo', nome: 'Registo', n: null },
  ]);
  protected readonly paginas = computed(() => Math.ceil(this.pendentes().length / POR_PAGINA));
  protected readonly pag = linkedSignal<number, number>({
    source: this.paginas,
    computation: (n, p) => Math.min(p?.value ?? 0, Math.max(0, n - 1)),
  });
  protected readonly pagina = computed(() =>
    this.pendentes().slice(this.pag() * POR_PAGINA, (this.pag() + 1) * POR_PAGINA),
  );
  protected readonly selId = signal<string | null>(null);
  protected readonly sel = computed<Product | undefined>(
    () => this.pagina().find((p) => p.id === this.selId()) ?? this.pagina()[0],
  );
  protected readonly procura = linkedSignal({
    source: () => this.sel()?.id,
    computation: () => '',
  });
  protected readonly candidatos = computed(() => {
    const p = this.sel();
    if (!p) return [];
    const q = semAcentos(this.procura().trim());
    if (!q) return this.parecidos(p).slice(0, 4);
    return this.confirmados()
      .filter((x) => semAcentos(`${x.brand} ${x.name}`).includes(q))
      .slice(0, 6)
      .map((x) => ({ p: x, s: similaridade(p.name, `${x.brand} ${x.name}`) }));
  });
  protected readonly destinoId = linkedSignal<string | undefined, string | null>({
    source: () => this.sel()?.id,
    computation: () => null,
  });
  protected readonly destino = computed(() =>
    this.confirmados().find((p) => p.id === this.destinoId()),
  );
  protected readonly aFundir = signal(false);
  protected readonly aEditar = signal<Product | null>(null);
  protected readonly marca = signal('');
  protected readonly novaCat = signal<Categoria>('Outro');
  protected readonly q = signal('');
  protected readonly cat = signal('');
  protected readonly catalogo = computed(() => {
    const q = semAcentos(this.q().trim());
    return this.confirmados()
      .filter(
        (p) =>
          (!this.cat() || p.category === this.cat()) &&
          semAcentos(`${p.brand} ${p.name}`).includes(q),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  protected parecidos(p: Product) {
    return this.confirmados()
      .map((x) => ({ p: x, s: similaridade(p.name, `${x.brand} ${x.name}`) }))
      .filter((x) => x.s >= 0.3)
      .sort((a, b) => b.s - a.s);
  }
  protected pct(s: number): string {
    return `${Math.round(s * 100)}%`;
  }
  protected resumo(p: Product): string {
    const s = this.store.sobreProduto(p.id);
    const n = plural(this.store.itensDoProduto(p.id), 'peça', 'peças');
    return s.max ? `${n}, ${s.min === s.max ? kz(s.min) : `${kz(s.min)} a ${kz(s.max)}`}` : n;
  }
  protected confirmar(p: Product): void {
    this.store.confirmarProduto(p);
    this.ui.toast(`«${p.name}» entrou no catálogo`);
  }
  protected fundir(): void {
    const de = this.sel()!;
    const para = this.destino()!;
    this.aFundir.set(false);
    this.store.fundirProdutos(de, para);
    this.ui.toast(`Fundido em «${para.name}»`, 'Ver registo', () =>
      this.router.navigate(['/admin'], { queryParams: { sec: 'registo' } }),
    );
  }
  protected editar(p: Product): void {
    this.marca.set(p.brand);
    this.novaCat.set(p.category);
    this.aEditar.set(p);
  }
  protected guardarEdicao(p: Product): void {
    this.store.editarProduto(p, { brand: this.marca().trim(), category: this.novaCat() });
    this.aEditar.set(null);
    this.ui.toast('Produto guardado');
  }
}
