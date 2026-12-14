import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { haQuanto, kz, plural, semAcentos, similaridade } from '../core/format';
import { CATEGORIAS, Categoria, Product } from '../core/models';
import { Store } from '../core/store';
import { Ui } from '../core/ui';
import { Sheet } from '../shared/ui-parts';

const POR_PAGINA = 5;

/** Moderação do catálogo. Nunca mostra campos para editar preços ou aquisições. */
@Component({
  selector: 'sa-admin',
  imports: [FormsModule, RouterLink, Sheet],
  styleUrl: './admin.css',
  template: `
    <div class="pagina">
      <h1>Administração</h1>
      @if (store.me()?.role !== 'admin') {
        <div class="sa-empty"><h3>Esta área é da equipa</h3><p>Na demonstração, entra com a conta da equipa para a veres.</p><button type="button" class="sa-btn sa-btn--primary" (click)="store.entrarComo('equipa')">Entrar como equipa</button></div>
      } @else {
        <div class="sa-alert sa-alert--info so-mobile">A administração foi desenhada para o computador. Num ecrã pequeno, confirma bem antes de fundir.</div>
        <nav class="separadores" aria-label="Secções">
          @for (s of seccoes(); track s.k) { <a routerLink="/admin" [queryParams]="{ sec: s.k }" [attr.aria-current]="aba() === s.k ? 'page' : null">{{ s.nome }} @if (s.n !== null) { <span class="mono">{{ s.n }}</span> }</a> }
        </nav>

        @switch (aba()) {
          @case ('pendentes') {
            <div class="duas">
              <section aria-label="Produtos por confirmar">
                <ul class="lista">@for (p of pagina(); track p.id) {
                  <li><button type="button" [attr.aria-pressed]="sel()?.id === p.id" (click)="selId.set(p.id)"><span class="cresce"><b>{{ p.name }}</b><small class="mudo">{{ p.category }} · {{ ha(p.createdAt) }} · {{ plural(store.itensDoProduto(p.id), 'peça', 'peças') }}</small></span>@if (parecidos(p)[0]; as s) { <span class="sa-tag">{{ pct(s.s) }} parecido</span> }</button></li>
                } @empty { <li class="sa-empty"><h3>Não há produtos por confirmar</h3><p>Os produtos novos que a comunidade criar aparecem aqui.</p></li> }</ul>
                @if (paginas() > 1) { <div class="linha paginas"><button type="button" class="sa-btn sa-btn--sm" [disabled]="pag() === 0" (click)="pag.set(pag() - 1)">Anterior</button><span class="mono pequeno">{{ pag() + 1 }} de {{ paginas() }}</span><button type="button" class="sa-btn sa-btn--sm" [disabled]="pag() + 1 >= paginas()" (click)="pag.set(pag() + 1)">Seguinte</button></div> }
              </section>
              @if (sel(); as p) {
                <section class="painel pilha" [attr.aria-label]="'Decidir ' + p.name">
                  <div><p class="sa-caption">pendente</p><h2 class="subtitulo">{{ p.name }}</h2><p class="mudo pequeno">{{ resumo(p) }}</p></div>
                  <div><h3 class="rotulo">É o mesmo que um destes?</h3>
                    <label class="so-leitor" for="proc">Procurar no catálogo</label><input id="proc" class="campo" placeholder="Procurar no catálogo" [(ngModel)]="procura" />
                    @for (c of candidatos(); track c.p.id) { <label class="marca cand"><input type="radio" name="destino" [checked]="destinoId() === c.p.id" (change)="destinoId.set(c.p.id)" /><span class="cresce">{{ c.p.name }}<small class="mudo">{{ c.p.brand }} · {{ c.p.category }} · {{ resumo(c.p) }}</small></span><span class="mono pequeno">{{ pct(c.s) }}</span></label> }
                    @empty { <p class="mudo pequeno vazio">Nada parecido no catálogo.</p> }</div>
                  <div class="linha linha--quebra"><button type="button" class="sa-btn sa-btn--primary" [disabled]="!destino()" (click)="aFundir.set(true)">Fundir no escolhido</button><button type="button" class="sa-btn" (click)="confirmar(p)">Confirmar como novo</button><button type="button" class="sa-btn sa-btn--ghost" (click)="editar(p)">Editar</button></div>
                </section>
              }
            </div>
          }
          @case ('catalogo') {
            <div class="linha filtros"><input class="campo cresce" aria-label="Procurar produto" placeholder="Procurar produto ou marca" [(ngModel)]="q" /><select class="campo cat" aria-label="Categoria" [(ngModel)]="cat"><option value="">Todas</option>@for (c of categorias; track c) { <option [value]="c">{{ c }}</option> }</select></div>
            <div class="rolar"><table class="sa-receipt"><thead><tr><th>Produto</th><th>Marca</th><th>Categoria</th><th class="num">Peças</th><th></th></tr></thead><tbody>
              @for (p of catalogo(); track p.id) { <tr><td><b>{{ p.name }}</b></td><td>{{ p.brand || '—' }}</td><td>{{ p.category }}</td><td class="num">{{ store.itensDoProduto(p.id) }}</td><td class="num"><button type="button" class="sa-btn sa-btn--sm" [attr.aria-label]="'Editar ' + p.name" (click)="editar(p)">Editar</button></td></tr> }
              @empty { <tr><td colspan="5">Nenhum produto com esta pesquisa.</td></tr> }</tbody></table></div>
          }
          @case ('denuncias') {
            <ul class="pilha pilha--junta dens">@for (r of store.reports(); track r.id) {
              <li class="painel"><div class="linha"><b class="cresce">{{ r.label }}</b><span class="sa-tag">{{ r.status }}</span></div><p>{{ r.reason }}{{ r.details ? ': «' + r.details + '»' : '' }}</p><p class="mudo pequeno">&#64;{{ store.user(r.reporterId).handle }} · {{ ha(r.createdAt) }}</p>
                <div class="linha linha--quebra"><a class="sa-btn sa-btn--sm" [routerLink]="r.link" [fragment]="r.target === 'comentário' ? 'c-' + r.targetId : undefined">Ver {{ r.target }}</a>@if (r.status === 'aberta') { @if (r.target === 'comentário') { <button type="button" class="sa-btn sa-btn--sm sa-btn--danger" (click)="store.fecharDenuncia(r.id, 'resolvida', true)">Remover comentário</button> } @else { <button type="button" class="sa-btn sa-btn--sm" (click)="store.fecharDenuncia(r.id, 'resolvida')">Marcar resolvida</button> } <button type="button" class="sa-btn sa-btn--sm sa-btn--ghost" (click)="store.fecharDenuncia(r.id, 'ignorada')">Ignorar</button> }</div></li>
            } @empty { <li class="sa-empty"><h3>Sem denúncias</h3><p>Quando alguém denunciar algo, aparece aqui.</p></li> }</ul>
          }
          @case ('registo') {
            <ul class="registo">@for (a of store.audit(); track a.id) { <li><span class="cresce">{{ a.text }}</span><span class="mudo pequeno">&#64;{{ store.user(a.userId).handle }} · {{ ha(a.createdAt) }}</span></li> } @empty { <li class="mudo">Ainda não há decisões registadas.</li> }</ul>
          }
        }
      }
    </div>
    @if (aFundir() && sel() && destino()) {
      <sa-sheet titulo="Fundir produtos" (fechou)="aFundir.set(false)"><p>«{{ sel()!.name }}» passa a ser «{{ destino()!.name }}» em {{ plural(store.itensDoProduto(sel()!.id), 'peça', 'peças') }}.</p><p class="mudo pequeno">Os preços, as lojas e as datas que as pessoas escreveram ficam iguais. A fusão não se desfaz aqui.</p><button type="button" class="sa-btn sa-btn--primary" (click)="fundir()">Fundir produtos</button></sa-sheet>
    }
    @if (aEditar(); as p) {
      <sa-sheet titulo="Editar produto" (fechou)="aEditar.set(null)"><form class="pilha" (ngSubmit)="guardarEdicao(p)"><b>{{ p.name }}</b><div><label class="rotulo" for="em">Marca</label><input id="em" name="marca" class="campo" maxlength="60" [(ngModel)]="marca" /></div><div><label class="rotulo" for="ec">Categoria</label><select id="ec" name="cat" class="campo" [(ngModel)]="novaCat">@for (c of categorias; track c) { <option [value]="c">{{ c }}</option> }</select></div><button class="sa-btn sa-btn--primary">Guardar produto</button></form></sa-sheet>
    }`,
})
export class Admin {
  protected readonly store = inject(Store);
  private readonly ui = inject(Ui);
  private readonly router = inject(Router);
  readonly sec = input<string>();
  protected readonly aba = computed(() => (['catalogo', 'denuncias', 'registo'].includes(this.sec() ?? '') ? this.sec()! : 'pendentes'));
  protected readonly ha = haQuanto;
  protected readonly plural = plural;
  protected readonly categorias = CATEGORIAS;

  protected readonly pendentes = computed(() => this.store.products().filter((p) => p.status === 'pendente').sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
  private readonly confirmados = computed(() => this.store.products().filter((p) => p.status === 'confirmado'));
  protected readonly seccoes = computed(() => [
    { k: 'pendentes', nome: 'Por confirmar', n: this.pendentes().length }, { k: 'catalogo', nome: 'Catálogo', n: this.confirmados().length },
    { k: 'denuncias', nome: 'Denúncias', n: this.store.reports().filter((r) => r.status === 'aberta').length }, { k: 'registo', nome: 'Registo', n: null },
  ]);
  protected readonly paginas = computed(() => Math.ceil(this.pendentes().length / POR_PAGINA));
  protected readonly pag = linkedSignal<number, number>({ source: this.paginas, computation: (n, p) => Math.min(p?.value ?? 0, Math.max(0, n - 1)) });
  protected readonly pagina = computed(() => this.pendentes().slice(this.pag() * POR_PAGINA, (this.pag() + 1) * POR_PAGINA));
  protected readonly selId = signal<string | null>(null);
  protected readonly sel = computed<Product | undefined>(() => this.pagina().find((p) => p.id === this.selId()) ?? this.pagina()[0]);
  protected readonly procura = linkedSignal({ source: () => this.sel()?.id, computation: () => '' });
  protected readonly candidatos = computed(() => {
    const p = this.sel();
    if (!p) return [];
    const q = semAcentos(this.procura().trim());
    if (!q) return this.parecidos(p).slice(0, 4);
    return this.confirmados().filter((x) => semAcentos(`${x.brand} ${x.name}`).includes(q)).slice(0, 6).map((x) => ({ p: x, s: similaridade(p.name, `${x.brand} ${x.name}`) }));
  });
  protected readonly destinoId = linkedSignal<string | undefined, string | null>({ source: () => this.sel()?.id, computation: () => null });
  protected readonly destino = computed(() => this.confirmados().find((p) => p.id === this.destinoId()));
  protected readonly aFundir = signal(false);
  protected readonly aEditar = signal<Product | null>(null);
  protected readonly marca = signal('');
  protected readonly novaCat = signal<Categoria>('Outro');
  protected readonly q = signal('');
  protected readonly cat = signal('');
  protected readonly catalogo = computed(() => {
    const q = semAcentos(this.q().trim());
    return this.confirmados().filter((p) => (!this.cat() || p.category === this.cat()) && semAcentos(`${p.brand} ${p.name}`).includes(q)).sort((a, b) => a.name.localeCompare(b.name));
  });

  protected parecidos(p: Product) {
    return this.confirmados().map((x) => ({ p: x, s: similaridade(p.name, `${x.brand} ${x.name}`) })).filter((x) => x.s >= 0.3).sort((a, b) => b.s - a.s);
  }
  protected pct(s: number): string { return `${Math.round(s * 100)}%`; }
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
    this.ui.toast(`Fundido em «${para.name}»`, 'Ver registo', () => this.router.navigate(['/admin'], { queryParams: { sec: 'registo' } }));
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
