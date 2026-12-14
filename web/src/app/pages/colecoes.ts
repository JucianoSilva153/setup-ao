import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { plural } from '../core/format';
import { SetupVersion } from '../core/models';
import { Store } from '../core/store';
import { Ui } from '../core/ui';
import { Icon } from '../shared/icon';
import { PrecisaSessao } from '../shared/precisa-sessao';
import { SetupCard } from '../shared/setup-card';
import { SetupPhoto, Sheet } from '../shared/ui-parts';

const existe = (v: SetupVersion | undefined): v is SetupVersion => !!v;

@Component({
  selector: 'sa-colecoes',
  imports: [FormsModule, RouterLink, Icon, PrecisaSessao, SetupCard, SetupPhoto, Sheet],
  template: `
    <div class="pagina">
      <div class="cabeca"><h1 class="titulo">Coleções</h1>
        @if (store.me()) { <button type="button" class="sa-btn" (click)="nova.set(true)"><sa-icon name="publicar" [size]="16" />Nova coleção</button> }</div>
      @if (!store.me()) { <sa-precisa-sessao titulo="Guarda os setups que te inspiram" texto="Entra para juntar versões em coleções só tuas." /> }
      @else {
        <ul class="cols">
          @for (c of store.minhasColecoes(); track c.id) {
            <li><a class="col" [routerLink]="['/colecoes', c.id]">
              <span class="mosaico">@for (v of capas(c.versionIds); track v.id) { <sa-photo class="f" [photo]="v.photos[0]" [tom]="v.userId" alt="" /> } @empty { <sa-icon name="colecoes" [size]="24" /> }</span>
              <b>{{ c.name }}</b><span class="mudo pequeno">{{ plural(c.versionIds.length, 'setup', 'setups') }}</span></a></li>
          } @empty { <li class="sa-empty largo"><h3>Ainda não tens coleções</h3><p>Junta setups por ideia, como «Home office até 1M».</p><button type="button" class="sa-btn sa-btn--primary" (click)="nova.set(true)">Criar coleção</button></li> }
        </ul>
        <h2 class="subtitulo todos">Tudo o que guardaste <span class="sa-caption">{{ guardados().length }}</span></h2>
        <div class="grelha">@for (v of guardados(); track v.id) { <sa-setup-card [v]="v" /> } @empty { <div class="sa-empty largo"><h3>Ainda não guardaste nada</h3><p>Toca no marcador de um setup para o guardares aqui.</p><a class="sa-btn" routerLink="/">Ver setups</a></div> }</div>
      }
    </div>
    @if (nova()) {
      <sa-sheet titulo="Nova coleção" (fechou)="nova.set(false)">
        <form class="pilha" (ngSubmit)="criar()"><div><label class="rotulo" for="nc">Nome</label><input id="nc" name="nome" class="campo" maxlength="60" placeholder="Ex.: Home office até 1M" [(ngModel)]="nome" /></div>
          <button class="sa-btn sa-btn--primary" [disabled]="!nome().trim()">Criar coleção</button></form>
      </sa-sheet>
    }`,
  styles: `
    .cols { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: var(--space-4); }
    .col { display: block; } .col b { display: block; margin-top: var(--space-2); font: 600 14px/20px var(--font-sans); }
    .mosaico { display: grid; grid-template-columns: repeat(2, 1fr); gap: 2px; aspect-ratio: 4 / 3; border-radius: var(--radius-lg); overflow: hidden; background: var(--surface-chip); place-items: stretch; }
    .mosaico sa-icon { grid-column: 1 / -1; place-self: center; color: var(--ink-muted); } .f:only-child { grid-column: 1 / -1; }
    .todos { margin: var(--space-8) 0 var(--space-3); } .largo { grid-column: 1 / -1; }
  `,
})
export class Colecoes {
  protected readonly store = inject(Store);
  protected readonly plural = plural;
  protected readonly nova = signal(false);
  protected readonly nome = signal('');
  protected readonly guardados = computed(() => this.store.meusGuardados().map((id) => this.store.version(id)).filter(existe));
  protected capas(ids: string[]): SetupVersion[] { return ids.map((id) => this.store.version(id)).filter(existe).slice(0, 4); }
  protected criar(): void {
    if (!this.nome().trim()) return;
    this.store.criarColecao(this.nome().trim());
    this.nome.set('');
    this.nova.set(false);
  }
}

@Component({
  selector: 'sa-colecao-detalhe',
  imports: [FormsModule, RouterLink, Icon, SetupCard, Sheet],
  template: `
    <div class="pagina">
      <a class="elo volta" routerLink="/colecoes">Todas as coleções</a>
      @if (c(); as c) {
        <div class="cabeca"><div><h1 class="titulo">{{ c.name }}</h1><p class="mudo">{{ plural(versoes().length, 'setup', 'setups') }}, cada um na versão que guardaste</p></div>
          <div class="linha"><button type="button" class="sa-btn" (click)="nome.set(c.name); modo.set('nome')"><sa-icon name="editar" [size]="16" />Mudar nome</button>
            <button type="button" class="sa-icon-btn" aria-label="Apagar coleção" (click)="modo.set('apagar')"><sa-icon name="apagar" /></button></div></div>
        <div class="grelha">
          @for (v of versoes(); track v.id) { <div><sa-setup-card [v]="v" /><button type="button" class="elo tirar" (click)="store.alternarNaColecao(c.id, v.id)">Tirar da coleção</button></div> }
          @empty { <div class="sa-empty largo"><h3>Esta coleção está vazia</h3><p>Guarda um setup e escolhe esta coleção.</p><a class="sa-btn" routerLink="/">Ver setups</a></div> }
        </div>
        @if (modo() === 'nome') { <sa-sheet titulo="Mudar nome" (fechou)="modo.set(null)"><form class="pilha" (ngSubmit)="renomear()"><div><label class="rotulo" for="rn">Nome</label><input id="rn" name="nome" class="campo" maxlength="60" [(ngModel)]="nome" /></div><button class="sa-btn sa-btn--primary" [disabled]="!nome().trim()">Guardar nome</button></form></sa-sheet> }
        @if (modo() === 'apagar') { <sa-sheet titulo="Apagar coleção" (fechou)="modo.set(null)"><p>«{{ c.name }}» desaparece. Os setups continuam nos teus guardados.</p><button type="button" class="sa-btn sa-btn--danger" (click)="apagar()">Apagar coleção</button></sa-sheet> }
      } @else { <div class="sa-empty"><h1 class="subtitulo">Esta coleção não existe</h1><p>Pode ter sido apagada, ou é de outra conta.</p><a class="sa-btn" routerLink="/colecoes">Ver coleções</a></div> }
    </div>`,
  styles: `.volta, .tirar { display: inline-flex; align-items: center; min-height: var(--size-touch); } .largo { grid-column: 1 / -1; }`,
})
export class ColecaoDetalhe {
  protected readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly ui = inject(Ui);
  readonly id = input.required<string>();
  protected readonly plural = plural;
  protected readonly nome = signal('');
  protected readonly modo = signal<'nome' | 'apagar' | null>(null);
  protected readonly c = computed(() => this.store.minhasColecoes().find((x) => x.id === this.id()));
  protected readonly versoes = computed(() => (this.c()?.versionIds ?? []).map((id) => this.store.version(id)).filter(existe));
  protected renomear(): void {
    if (!this.nome().trim()) return;
    this.store.renomearColecao(this.id(), this.nome().trim());
    this.modo.set(null);
  }
  protected apagar(): void {
    this.modo.set(null);
    this.store.apagarColecao(this.id());
    this.ui.toast('Coleção apagada');
    this.router.navigate(['/colecoes']);
  }
}
