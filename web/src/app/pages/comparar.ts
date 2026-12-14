import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { diferencas } from '../core/diff';
import { delta, kz, mesAno, total, totalItem } from '../core/format';
import { Store } from '../core/store';
import { Icon } from '../shared/icon';
import { SetupPhoto } from '../shared/ui-parts';
import { NaoEncontrado } from './nao-encontrado';

@Component({
  selector: 'sa-comparar',
  imports: [RouterLink, Icon, SetupPhoto, NaoEncontrado],
  template: `
    @if (va(); as x) { @if (vb(); as y) {
      <div class="pagina estreita">
        <div class="linha topo"><a class="sa-icon-btn" [routerLink]="['/', handle()]" aria-label="Voltar ao setup"><sa-icon name="voltar" /></a>
          <div><h1 class="titulo">Comparar versões</h1><p class="mono mudo pequeno">setups.ao/{{ handle() }}</p></div></div>

        <div class="pares">
          @for (l of [{ v: x, k: 'a', nome: 'Antes' }, { v: y, k: 'b', nome: 'Depois' }]; track l.k) {
            <section class="pilha pilha--junta" [attr.aria-label]="l.nome">
              <label class="rotulo" [for]="'sel-' + l.k">{{ l.nome }}</label>
              <select class="campo" [id]="'sel-' + l.k" (change)="escolher(l.k, $event)">
                @for (o of versoes(); track o.id) { <option [value]="o.n" [selected]="o.n === l.v.n">v{{ o.n }} · {{ mesAno(o.createdAt) }}</option> }
              </select>
              <sa-photo class="foto" [photo]="l.v.photos[0]" [tom]="l.v.userId" [alt]="'Foto da v' + l.v.n" />
              <b>{{ l.v.change }}</b>
              <p class="mono">{{ kz(total(l.v.items)) }}</p><p class="mudo pequeno">{{ l.v.items.length }} peças</p>
            </section>
          }
        </div>

        @if (x.id === y.id) { <div class="sa-alert sa-alert--info">Escolhe duas versões diferentes para ver o que mudou.</div> }
        @else {
          <div class="painel linha resumo"><span>Diferença no total</span><span class="mono fim">{{ delta(d()!.custo) }}</span></div>
          @for (g of grupos(); track g.nome) {
            <section class="grupo"><h2 class="subtitulo">{{ g.nome }} <span class="sa-caption">{{ g.itens.length }}</span></h2>
              <ul>@for (i of g.itens; track i.id) {
                <li><span class="sinal mono" aria-hidden="true">{{ g.sinal }}</span><span class="cresce">{{ store.nome(i) }}<small class="mudo">{{ i.category }} · {{ i.acquisition.origin }}</small></span><span class="mono pequeno">{{ kz(totalItem(i)) }}</span></li>
              } @empty { <li class="mudo">Nenhuma peça.</li> }</ul></section>
          }
        }
      </div>
    } } @else { <sa-nao-encontrado titulo="Não há versões para comparar" [ligacao]="['/', handle()]" acao="Ver o setup" texto="Este setup precisa de pelo menos uma versão publicada." /> }`,
  styles: `
    .estreita { max-width: 820px; } .topo { margin-bottom: var(--space-5); gap: var(--space-3); }
    .pares { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-3); margin-bottom: var(--space-5); }
    .foto { aspect-ratio: 16 / 11; border-radius: var(--radius-lg); }
    .resumo { font-weight: 600; }
    .grupo { margin-top: var(--space-6); }
    li { display: flex; align-items: center; gap: var(--space-2); min-height: 52px; border-bottom: 1px solid var(--line-soft); font-size: 14px; }
    small { display: block; font-size: 12px; } .sinal { width: 16px; }
  `,
})
export class Comparar {
  protected readonly store = inject(Store);
  private readonly router = inject(Router);
  readonly handle = input.required<string>();
  readonly a = input<string>();
  readonly b = input<string>();
  protected readonly kz = kz;
  protected readonly delta = delta;
  protected readonly mesAno = mesAno;
  protected readonly total = total;
  protected readonly totalItem = totalItem;
  protected readonly versoes = computed(() => {
    const u = this.store.userPorHandle(this.handle());
    return u ? this.store.versoes(u.id) : [];
  });
  protected readonly va = computed(() => this.versoes().find((v) => v.n === Number(this.a())) ?? this.versoes().at(-2) ?? this.versoes()[0]);
  protected readonly vb = computed(() => this.versoes().find((v) => v.n === Number(this.b())) ?? this.versoes().at(-1));
  protected readonly d = computed(() => (this.vb() ? diferencas(this.va(), this.vb()!) : null));
  protected readonly grupos = computed(() => {
    const d = this.d();
    return d ? [{ nome: 'Entrou', sinal: '+', itens: d.entrou }, { nome: 'Saiu', sinal: '−', itens: d.saiu }, { nome: 'Mantém-se', sinal: '=', itens: d.mantem }] : [];
  });
  protected escolher(k: string, e: Event): void {
    const queryParams = { a: this.va()!.n, b: this.vb()!.n, [k]: (e.target as HTMLSelectElement).value };
    this.router.navigate([], { queryParams, replaceUrl: true });
  }
}
