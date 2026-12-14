import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { haQuanto, plural } from '../core/format';
import { Comment } from '../core/models';
import { Store } from '../core/store';
import { Avatar } from '../shared/ui-parts';

@Component({
  selector: 'sa-perguntas',
  imports: [RouterLink, Avatar],
  template: `
    <div class="pagina pagina--estreita">
      <h1>Perguntas</h1>
      <p class="mudo intro">O que a comunidade quer saber sobre os setups. Se tens a peça, a tua resposta ajuda.</p>
      <div class="separadores" role="group" aria-label="Estado">
        <button type="button" [attr.aria-pressed]="!respondidas()" (click)="ir({ estado: null })">Por responder <span class="mono">{{ store.perguntasAbertas().length }}</span></button>
        <button type="button" [attr.aria-pressed]="respondidas()" (click)="ir({ estado: 'respondidas' })">Com resposta útil <span class="mono">{{ store.perguntas().length - store.perguntasAbertas().length }}</span></button>
      </div>
      <div class="temas" role="group" aria-label="Tema">
        <button type="button" class="sa-chip" [attr.aria-pressed]="!tema()" (click)="ir({ tema: null })">Todos os temas</button>
        @for (t of temas(); track t) { <button type="button" class="sa-chip" [attr.aria-pressed]="tema() === t" (click)="ir({ tema: t })">{{ t }}</button> }
      </div>
      <ul class="pilha pilha--junta">
        @for (p of lista(); track p.comment.id) {
          <li><a class="painel" [routerLink]="['/', store.user(p.version.userId).handle, 'v' + p.version.n]" [fragment]="'c-' + p.comment.id">
            <span class="linha"><sa-avatar [user]="store.user(p.comment.userId)" [size]="24" /><span class="pequeno"><b>&#64;{{ store.user(p.comment.userId).handle }}</b><span class="mudo">&ngsp;· {{ ha(p.comment.createdAt) }}</span></span><span class="sa-tag sa-tag--outline fim">{{ p.tema }}</span></span>
            <span class="texto">{{ p.comment.body }}</span>
            <span class="mudo pequeno">No setup de &#64;{{ store.user(p.version.userId).handle }} · {{ plural(p.respostas.length, 'resposta', 'respostas') }}{{ querem(p.comment) }}</span>
          </a></li>
        } @empty { <li class="sa-empty"><h3>Nada por aqui</h3><p>Não há perguntas com estes filtros.</p><button type="button" class="sa-btn" (click)="ir({ tema: null, estado: null })">Limpar filtros</button></li> }
      </ul>
    </div>`,
  styles: `
    .intro { margin: var(--space-2) 0 var(--space-4); } .temas { display: flex; gap: var(--space-1-5); overflow-x: auto; padding: var(--space-4) 0; scrollbar-width: none; }
    a.painel { display: flex; flex-direction: column; gap: var(--space-2); } a.painel:hover { border-color: var(--line-strong); }
    .texto { font: 500 15px/22px var(--font-sans); overflow-wrap: anywhere; }
  `,
})
export class Perguntas {
  protected readonly store = inject(Store);
  private readonly router = inject(Router);
  readonly estado = input<string>();
  readonly tema = input<string>();
  protected readonly ha = haQuanto;
  protected readonly plural = plural;
  protected readonly respondidas = computed(() => this.estado() === 'respondidas');
  protected readonly temas = computed(() => [...new Set(this.store.perguntas().map((p) => p.tema))]);
  protected readonly lista = computed(() =>
    this.store.perguntas().filter((p) => !!p.comment.helpfulReplyId === this.respondidas() && (!this.tema() || p.tema === this.tema())),
  );
  protected querem(c: Comment): string {
    const n = c.baseFollowers + c.followers.length;
    return n ? ` · mais ${n} ${n === 1 ? 'pessoa quer' : 'pessoas querem'} saber` : '';
  }
  protected ir(queryParams: Record<string, string | null>): void {
    this.router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl: true });
  }
}
