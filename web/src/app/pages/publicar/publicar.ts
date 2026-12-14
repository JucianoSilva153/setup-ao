import { Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { diferencas } from '../../core/diff';
import { delta, haQuanto, kz, total, totalItem } from '../../core/format';
import { Store } from '../../core/store';
import { Ui } from '../../core/ui';
import { Icon } from '../../shared/icon';
import { PrecisaSessao } from '../../shared/precisa-sessao';
import { Sheet } from '../../shared/ui-parts';
import { Envios } from './envios';

/** Moldura dos 4 passos: cabeçalho, passos e, no desktop, o recibo da versão nova ao vivo. */
@Component({
  selector: 'sa-publicar',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Icon, PrecisaSessao, Sheet],
  styleUrl: './publicar.css',
  template: `
    <header class="topo">
      <button type="button" class="sa-icon-btn" aria-label="Fechar e guardar rascunho" (click)="fechar()"><sa-icon name="fechar" /></button>
      <div class="cresce"><b>{{ d() ? (d()!.n === 1 ? 'Publicar setup' : 'Nova versão v' + d()!.n) : 'Publicar' }}</b>
        @if (d(); as d) { <span class="sa-caption guardado"><span class="so-desktop">rascunho </span>guardado · {{ guardado() }}</span> }</div>
      @if (d(); as d) {
        <button type="button" class="sa-icon-btn" aria-label="Apagar rascunho" (click)="aApagar.set(true)"><sa-icon name="apagar" /></button>
        <a class="sa-btn sa-btn--sm" routerLink="/publicar/previa">Pré-visualizar</a>
      }
    </header>

    @if (!store.me()) { <div class="pagina"><sa-precisa-sessao titulo="Entra para publicar" texto="O rascunho fica guardado na tua conta." /></div> }
    @else if (d(); as d) {
      <nav class="passos" aria-label="Passos">
        @for (p of passos; track p.rota; let i = $index) {
          <a [routerLink]="['/publicar', p.rota]" routerLinkActive="ativo" ariaCurrentWhenActive="step"><span class="mono">{{ i + 1 }}</span>{{ p.nome }}</a>
        }
      </nav>
      @if (envios.texto()) { <div class="envio" role="status"><sa-icon name="repetir" [size]="16" />{{ envios.texto() }}</div> }
      <div class="corpo">
        <div class="conteudo"><router-outlet /></div>
        <aside class="painel so-desktop" aria-label="Recibo da versão nova">
          <div class="linha"><h2 class="subtitulo">Recibo da v{{ d.n }}</h2><span class="sa-caption fim">{{ d.items.length }} peças</span></div>
          <ul>
            @for (i of d.items; track i.id) { <li><span class="cresce">{{ store.nome(i) }} @if (novas().has(i.id) && d.baseN) { <span class="sa-version sa-version--new">nova</span> }</span><span class="mono">{{ kz(totalItem(i)) }}</span></li> }
            @empty { <li class="mudo">As peças que juntares aparecem aqui.</li> }
            @for (i of dif()?.saiu; track i.id) { <li class="saiu"><span class="cresce"><s>{{ store.nome(i) }}</s></span><span class="mono">saiu</span></li> }
          </ul>
          <div class="linha soma"><span>Total</span><span class="mono fim">{{ kz(total(d.items)) }}</span></div>
          @if (dif(); as x) { <p class="mono mudo pequeno direita">vs v{{ d.baseN }}: {{ delta(x.custo) }}</p> }
        </aside>
      </div>
    } @else {
      <div class="pagina pagina--estreita pilha">
        @if (atual(); as a) {
          <h1>Como queres começar?</h1>
          <button type="button" class="painel escolha" (click)="comecar(true)"><b>Partir da v{{ a.n }}</b><span class="mudo">Copiamos as {{ a.items.length }} peças, as fotos e os detalhes. Mudas só o que mudou no setup.</span></button>
          <button type="button" class="painel escolha" (click)="comecar(false)"><b>Começar do zero</b><span class="mudo">Uma v{{ a.n + 1 }} em branco. As versões anteriores ficam como estão.</span></button>
        } @else {
          <h1>Publica o teu setup</h1><p class="mudo">Precisas de uma foto e de pelo menos uma peça. O resto podes juntar depois, noutra versão.</p>
          <button type="button" class="sa-btn sa-btn--primary" (click)="comecar(false)">Começar</button>
        }
      </div>
    }
    @if (aApagar()) { <sa-sheet titulo="Apagar rascunho" (fechou)="aApagar.set(false)"><p>Perdes o que escreveste nesta versão. As versões publicadas ficam como estão.</p><button type="button" class="sa-btn sa-btn--danger" (click)="apagar()">Apagar rascunho</button></sa-sheet> }`,
})
export class Publicar {
  protected readonly store = inject(Store);
  protected readonly envios = inject(Envios);
  private readonly ui = inject(Ui);
  private readonly router = inject(Router);
  protected readonly kz = kz;
  protected readonly delta = delta;
  protected readonly total = total;
  protected readonly totalItem = totalItem;
  protected readonly passos = [
    { rota: 'fotos', nome: 'Fotos' }, { rota: 'pecas', nome: 'Peças' }, { rota: 'detalhes', nome: 'Detalhes' }, { rota: 'rever', nome: 'Rever' },
  ];
  protected readonly d = this.store.rascunho;
  protected readonly aApagar = signal(false);
  protected readonly atual = computed(() => (this.store.me() ? this.store.atual(this.store.me()!.id) : undefined));
  protected readonly dif = computed(() => {
    const d = this.d();
    const base = d?.baseVersionId ? this.store.version(d.baseVersionId) : undefined;
    return d && base ? diferencas(base, d) : null;
  });
  protected readonly novas = computed(() => new Set(this.dif()?.entrou.map((i) => i.id)));
  private readonly agora = signal(0);
  protected readonly guardado = computed(() => {
    const s = Math.round((this.agora() - Date.parse(this.d()!.savedAt)) / 1000);
    return s < 2 ? 'agora' : s < 60 ? `há ${s} s` : haQuanto(this.d()!.savedAt);
  });

  constructor() {
    const destruir = inject(DestroyRef);
    afterNextRender(() => {
      this.agora.set(Date.now());
      const t = setInterval(() => this.agora.set(Date.now()), 3000);
      destruir.onDestroy(() => clearInterval(t));
    });
  }
  protected comecar(derivar: boolean): void {
    this.store.iniciarRascunho(derivar);
    this.router.navigate(['/publicar/fotos']);
  }
  protected apagar(): void {
    this.aApagar.set(false);
    this.store.apagarRascunho();
    this.ui.toast('Rascunho apagado');
  }
  protected fechar(): void {
    if (this.d()) this.ui.toast('Rascunho guardado. Continuas quando quiseres');
    this.router.navigate(['/']);
  }
}
