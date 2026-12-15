import { Component, computed, inject, input, linkedSignal, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { kz, lerNumero, plural, similaridade, valorOriginal } from '../../core/format';
import { CAMBIO, CATEGORIAS, Categoria, ESTADOS, Item, Moeda, ORIGENS, Origem, Pin, Product, grupoOrigem } from '../../core/models';
import { Store } from '../../core/store';
import { Ui } from '../../core/ui';
import { Icon } from '../../shared/icon';
import { SetupPhoto } from '../../shared/ui-parts';

interface Form {
  id: string; nome: string; produtoId?: string; categoria: Categoria; origem: Origem; loja: string; data: string; estado: string;
  moeda: Moeda; preco: string; cambio: string; importacao: boolean; frete: string; taxas: string; pin?: Pin;
}
const txt = (n: number) => (n ? valorOriginal(n) : '');

@Component({
  selector: 'sa-peca',
  imports: [FormsModule, RouterLink, Icon, SetupPhoto],
  styleUrl: './passos/passos.css',
  template: `
    <div class="linha"><a class="sa-icon-btn" routerLink="/publicar/pecas" aria-label="Voltar às peças"><sa-icon name="voltar" /></a><h1>{{ id() === 'nova' ? 'Adicionar peça' : 'Editar peça' }}</h1></div>

    <fieldset><legend class="rotulo">Categoria</legend><div class="chips">@for (c of categorias; track c) { <button type="button" class="sa-chip" [attr.aria-pressed]="f().categoria === c" (click)="por({ categoria: c })">{{ c }}</button> }</div></fieldset>

    <div>
      <label class="rotulo" for="nome">Que peça é?</label>
      <input id="nome" class="campo" maxlength="100" autocomplete="off" placeholder="Marca e modelo" [ngModel]="f().nome" (ngModelChange)="por({ nome: $event, produtoId: undefined }); criar.set(false)" [attr.aria-invalid]="!!erro('nome') || null" aria-describedby="e-nome" />
      <p id="e-nome" class="erro">{{ erro('nome') }}</p>
      @if (!f().produtoId && !criar() && f().nome.trim().length > 1) {
        <ul class="sug" aria-label="Sugestões do catálogo">
          @for (p of sugestoes(); track p.id) { <li><button type="button" (click)="escolher(p)">{{ p.name }}<small class="mudo">{{ sobre(p.id) }}</small></button></li> }
          <li><button type="button" (click)="criar.set(true)">Criar «{{ f().nome.trim() }}»<small class="mudo">Fica por confirmar pela equipa, mas já aparece no teu setup</small></button></li>
        </ul>
      }
      @if (criar()) { <p class="mudo pequeno">Produto novo. A equipa confirma ou junta a um igual que já exista.</p> }
    </div>

    @if (comunidade(); as c) {
      <section class="painel"><h2 class="subtitulo">O que a comunidade sabe</h2>
        <p>{{ c.setups ? 'Está em ' + plural(c.setups, 'setup', 'setups') + '.' : 'Ainda não está em nenhum setup.' }} @if (c.max) { Custou de <span class="mono">{{ kz(c.min) }}</span> a <span class="mono">{{ kz(c.max) }}</span>, com importação. }</p>
        @if (c.donos.length) { <p class="mudo pequeno">Quem tem: @for (u of c.donos.slice(0, 3); track u.id) { &#64;{{ u.handle }}{{ $last ? '' : ', ' }} }</p> }</section>
    }

    @if (fotos().length) {
      <section><div class="linha"><h2 class="rotulo cresce">Marca na foto (opcional)</h2>@if (f().pin) { <button type="button" class="elo" (click)="por({ pin: undefined })">Tirar marca</button> }</div>
        @if (fotos().length > 1) { <div class="chips fotos-n">@for (x of fotos(); track x.id; let i = $index) { <button type="button" class="sa-chip" [attr.aria-pressed]="foto()?.id === x.id" (click)="fotoId.set(x.id)">Foto {{ i + 1 }}</button> }</div> }
        <button type="button" class="palco" aria-label="Foto: toca onde está a peça, ou usa as setas do teclado" (click)="marcar($event)" (keydown)="mover($event)"><sa-photo [photo]="foto()" [tom]="store.me()?.id ?? ''" alt="" />@if (f().pin; as p) { @if (p.photoId === foto()?.id) { <span class="ponto" [style.left.%]="p.x" [style.top.%]="p.y"></span> } }</button>
        <p class="mudo pequeno">Toca na foto onde está a peça. Com o teclado, usa as setas.</p></section>
    }

    <fieldset><legend class="rotulo">De onde veio?</legend><div class="chips">@for (o of origens; track o) { <button type="button" class="sa-chip" [attr.aria-pressed]="f().origem === o" (click)="origem(o)">{{ o }}</button> }</div></fieldset>

    @if (f().origem !== 'Presente') {
      <div><label class="rotulo" for="loja">Loja ou vendedor (opcional)</label><input id="loja" class="campo" list="lojas" maxlength="60" [ngModel]="f().loja" (ngModelChange)="por({ loja: $event })" />
        <datalist id="lojas">@for (s of store.stores(); track s.id) { <option [value]="s.name"></option> }</datalist>
        @if (store.citacoesLoja(f().loja); as n) { <p class="mudo pequeno">Citada em {{ plural(n, 'setup', 'setups') }}</p> }</div>
    }
    <div class="dois">
      <div><label class="rotulo" for="data">Quando</label><input id="data" type="month" class="campo" placeholder="AAAA-MM" [max]="hoje" [ngModel]="f().data" (ngModelChange)="por({ data: $event })" [attr.aria-invalid]="!!erro('data') || null" /><p class="erro">{{ erro('data') }}</p></div>
      <div><label class="rotulo" for="estado">Estado</label><select id="estado" class="campo" [ngModel]="f().estado" (ngModelChange)="por({ estado: $event })">@for (e of estados; track e) { <option [value]="e">{{ e }}</option> }</select></div>
    </div>

    <section class="pilha">
      <fieldset><legend class="rotulo">Pagaste em</legend><div class="chips">@for (m of moedas; track m.v) { <button type="button" class="sa-chip" [attr.aria-pressed]="f().moeda === m.v" (click)="por({ moeda: m.v, cambio: txt(cambioDe[m.v]) })">{{ m.nome }}</button> }</div></fieldset>
      <div class="dois">
        <div><label class="rotulo" for="preco">Preço ({{ simbolo() }})</label><input id="preco" class="campo mono" inputmode="decimal" [ngModel]="f().preco" (ngModelChange)="por({ preco: $event })" [attr.aria-invalid]="!!erro('preco') || null" aria-describedby="e-preco" /><p id="e-preco" class="erro">{{ erro('preco') }}</p></div>
        @if (f().moeda !== 'AOA') { <div><label class="rotulo" for="cambio">Câmbio (Kz por {{ f().moeda }})</label><input id="cambio" class="campo mono" inputmode="decimal" [ngModel]="f().cambio" (ngModelChange)="por({ cambio: $event })" [attr.aria-invalid]="!!erro('cambio') || null" /><p class="erro">{{ erro('cambio') }}</p><p class="mudo pequeno">Valor de exemplo. Muda para o câmbio que pagaste.</p></div> }
      </div>
      <label class="marca"><input type="checkbox" [checked]="f().importacao" (change)="por({ importacao: !f().importacao })" />Teve custos de importação</label>
      @if (f().importacao) { <div class="dois"><div><label class="rotulo" for="frete">Frete (Kz)</label><input id="frete" class="campo mono" inputmode="decimal" [ngModel]="f().frete" (ngModelChange)="por({ frete: $event })" /></div><div><label class="rotulo" for="taxas">Taxas e alfândega (Kz)</label><input id="taxas" class="campo mono" inputmode="decimal" [ngModel]="f().taxas" (ngModelChange)="por({ taxas: $event })" /></div></div> }
    </section>

    <div class="painel">
      @if (f().moeda !== 'AOA') { <div class="conta"><span>{{ txt(contas().valor) || 0 }} {{ f().moeda }} × {{ txt(contas().cambio) || 0 }}</span><span class="mono">{{ kz(contas().aoa) }}</span></div> }
      @if (f().importacao) { <div class="conta"><span>Importação</span><span class="mono">{{ kz(contas().frete + contas().taxas) }}</span></div> }
      <div class="conta soma"><span>Total desta peça</span><span class="sa-price">{{ kz(contas().total) }}</span></div>
      <p class="mudo pequeno">Guardamos o preço original e o câmbio, por isso o valor não muda quando o kwanza mexer.</p>
    </div>

    <div class="rodape">@if (id() === 'nova') { <button type="button" class="sa-btn" (click)="guardar(true)">+ Outra</button> }<button type="button" class="sa-btn sa-btn--primary" (click)="guardar(false)">{{ id() === 'nova' ? 'Adicionar ao recibo' : 'Guardar peça' }}</button></div>`,
  styles: `.fotos-n { margin-bottom: var(--space-2); } p { font-size: 14px; } p.pequeno { font-size: 12px; margin-top: var(--space-1); }`,
})
export class Peca {
  protected readonly store = inject(Store);
  private readonly ui = inject(Ui);
  private readonly router = inject(Router);
  readonly id = input.required<string>();
  protected readonly kz = kz;
  protected readonly txt = txt;
  protected readonly plural = plural;
  protected readonly categorias = CATEGORIAS;
  protected readonly origens = ORIGENS;
  protected readonly estados = ESTADOS;
  protected readonly cambioDe = CAMBIO;
  protected readonly moedas: { v: Moeda; nome: string }[] = [{ v: 'AOA', nome: 'Kwanza' }, { v: 'USD', nome: 'Dólar' }, { v: 'EUR', nome: 'Euro' }];
  protected readonly hoje = new Date().toISOString().slice(0, 7);

  protected readonly f = linkedSignal<string, Form>({ source: this.id, computation: (id) => untracked(() => this.abrir(id)) });
  protected readonly criar = signal(false);
  protected readonly tentou = signal(false);
  protected readonly fotos = computed(() => this.store.rascunho()?.photos ?? []);
  protected readonly fotoId = linkedSignal<string, string | undefined>({ source: this.id, computation: () => untracked(() => this.f().pin?.photoId) });
  protected readonly foto = computed(() => this.fotos().find((x) => x.id === this.fotoId()) ?? this.fotos()[0]);
  protected readonly simbolo = computed(() => (this.f().moeda === 'AOA' ? 'Kz' : this.f().moeda));
  protected readonly comunidade = computed(() => (this.f().produtoId ? this.store.sobreProduto(this.f().produtoId!) : null));
  protected readonly sugestoes = computed(() => {
    const q = this.f().nome;
    return this.store.products().filter((p) => p.status !== 'fundido')
      .map((p) => ({ p, s: similaridade(q, `${p.brand} ${p.name}`) })).filter((x) => x.s > 0.35)
      .sort((a, b) => b.s - a.s).slice(0, 4).map((x) => x.p);
  });
  protected readonly contas = computed(() => {
    const f = this.f();
    const valor = lerNumero(f.preco);
    const cambio = f.moeda === 'AOA' ? 1 : lerNumero(f.cambio);
    const aoa = Math.round(valor * cambio);
    const frete = f.importacao ? lerNumero(f.frete) : 0;
    const taxas = f.importacao ? lerNumero(f.taxas) : 0;
    return { valor, cambio, aoa, frete, taxas, total: aoa + frete + taxas };
  });
  private readonly erros = computed<Record<string, string>>(() => ({
    nome: this.f().nome.trim().length > 1 ? '' : 'Escreve a marca e o modelo.',
    data: /^\d{4}-(0[1-9]|1[0-2])$/.test(this.f().data) && this.f().data <= this.hoje ? '' : 'Escolhe um mês até hoje.',
    preco: this.contas().valor > 0 || this.f().origem === 'Presente' ? '' : 'Escreve quanto pagaste.',
    cambio: this.contas().cambio > 0 ? '' : 'Escreve o câmbio.',
  }));
  protected erro(k: string): string { return this.tentou() ? this.erros()[k] : ''; }
  protected por(x: Partial<Form>): void { this.f.update((f) => ({ ...f, ...x })); }

  private abrir(id: string): Form {
    const i = this.store.rascunho()?.items.find((x) => x.id === id);
    if (!i) {
      return {
        id: this.store.novaPecaId(), nome: '', categoria: 'Computador', origem: 'Loja em Luanda', loja: '', data: this.hoje, estado: 'Novo',
        moeda: 'AOA', preco: '', cambio: '1', importacao: false, frete: '', taxas: '',
      };
    }
    const a = i.acquisition;
    const loja = this.store.loja(i);
    return {
      id: i.id, nome: this.store.nome(i), produtoId: i.productId, categoria: i.category, origem: a.origin, loja: loja === '—' ? '' : loja,
      data: a.date, estado: a.condition, moeda: a.currency, preco: txt(a.amount), cambio: txt(a.rate), importacao: a.freight + a.taxes > 0,
      frete: txt(a.freight), taxas: txt(a.taxes), pin: i.pin,
    };
  }
  protected sobre(id: string): string {
    const s = this.store.sobreProduto(id);
    return s.max ? `${s.min === s.max ? kz(s.min) : `${kz(s.min)} a ${kz(s.max)}`} · ${plural(s.setups, 'setup', 'setups')}` : 'Ainda sem preços';
  }
  protected escolher(p: Product): void { this.por({ nome: p.name, produtoId: p.id, categoria: p.category }); }
  protected origem(o: Origem): void {
    const imp = grupoOrigem(o) === 'Importadas';
    this.por({ origem: o, importacao: imp || this.contas().frete + this.contas().taxas > 0, loja: o === 'Presente' ? '' : this.f().loja });
  }
  protected marcar(e: MouseEvent): void {
    if (e.detail === 0) return; // Enter ou espaço no teclado: a posição muda com as setas.
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.fixar(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
  }
  protected mover(e: KeyboardEvent): void {
    const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
    if (!d) return;
    e.preventDefault();
    const p = this.f().pin?.photoId === this.foto()?.id ? this.f().pin! : { x: 50, y: 50 };
    this.fixar(p.x + d[0], p.y + d[1]);
  }
  private fixar(x: number, y: number): void {
    const lim = (n: number) => Math.round(Math.min(96, Math.max(4, n)));
    if (this.foto()) this.por({ pin: { photoId: this.foto()!.id, x: lim(x), y: lim(y) } });
  }

  protected guardar(outra: boolean): void {
    this.tentou.set(true);
    if (Object.values(this.erros()).some(Boolean)) {
      setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const f = this.f();
    const c = this.contas();
    const nome = f.nome.trim();
    const igual = this.store.products().find((p) => p.status !== 'fundido' && p.name.toLowerCase() === nome.toLowerCase());
    const productId = f.produtoId ?? igual?.id ?? this.store.criarProduto(nome, f.categoria);
    const anterior = this.store.rascunho()!.items.find((i) => i.id === f.id);
    const item: Item = {
      id: f.id, productId, category: f.categoria, pin: f.pin,
      short: anterior?.productId === productId ? anterior.short : nome.split(/\s+/).slice(0, 3).join(' ').slice(0, 24),
      acquisition: {
        origin: f.origem, storeId: this.store.lojaPorNome(f.loja), date: f.data, condition: f.estado, amount: c.valor, currency: f.moeda,
        rate: c.cambio, priceAoa: c.aoa, freight: c.frete, taxes: c.taxas,
      },
    };
    this.store.guardarPeca(item);
    this.tentou.set(false);
    this.criar.set(false);
    this.ui.toast(anterior ? 'Peça guardada' : `«${nome}» está no recibo`);
    if (!outra) {
      this.router.navigate(['/publicar/pecas']);
      return;
    }
    this.f.set(this.abrir('nova'));
    scrollTo({ top: 0 });
    document.getElementById('nome')?.focus();
  }
}
