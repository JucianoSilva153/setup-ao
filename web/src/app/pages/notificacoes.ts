import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { haQuanto } from '../core/format';
import { Store } from '../core/store';
import { PrecisaSessao } from '../shared/precisa-sessao';
import { Avatar } from '../shared/ui-parts';

@Component({
  selector: 'sa-notificacoes',
  imports: [RouterLink, Avatar, PrecisaSessao],
  template: `
    <div class="pagina pagina--estreita">
      <div class="cabeca"><h1 class="titulo">Notificações</h1>@if (store.porLer()) { <button type="button" class="sa-btn sa-btn--sm" (click)="store.lerTodas()">Marcar tudo como lido</button> }</div>
      @if (!store.me()) { <sa-precisa-sessao titulo="Entra para ver as tuas notificações" texto="Avisamos quando respondem às tuas perguntas ou reagem ao teu setup." /> }
      @else {
        <div class="separadores" role="group" aria-label="Mostrar"><button type="button" [attr.aria-pressed]="!so()" (click)="so.set(false)">Tudo</button><button type="button" [attr.aria-pressed]="so()" (click)="so.set(true)">Por ler <span class="mono">{{ store.porLer() }}</span></button></div>
        <ul>@for (n of lista(); track n.id) {
          <li><a [class.nova]="!n.readAt" [routerLink]="n.link" [fragment]="n.fragment" (click)="store.lerNotificacao(n.id)">
            <sa-avatar [user]="store.user(n.actorId)" [size]="36" /><span class="cresce"><b>&#64;{{ store.user(n.actorId).handle }}</b> {{ n.text }}<small class="mudo">{{ ha(n.createdAt) }}</small></span>
            @if (!n.readAt) { <span class="ponto"><span class="so-leitor">Por ler</span></span> }</a></li>
        } @empty { <li class="sa-empty"><h3>{{ so() ? 'Está tudo lido' : 'Ainda não há notificações' }}</h3><p>Quando alguém comentar, reagir ou responder, aparece aqui.</p></li> }</ul>
        <p class="pequeno mudo rodape">Escolhe o que recebes por email nas <a class="elo" routerLink="/definicoes">definições</a>.</p>
      }
    </div>`,
  styles: `
    li > a { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-2); border-bottom: 1px solid var(--line-soft); font-size: 14px; line-height: 20px; }
    li > a:hover { background: var(--surface-sunken); } .nova { background: var(--surface); } small { display: block; font-size: 12px; line-height: 16px; }
    .ponto { width: 8px; height: 8px; border-radius: var(--radius-full); background: var(--accent); box-shadow: 0 0 0 1px var(--ink); flex: none; } .rodape { margin-top: var(--space-4); }
  `,
})
export class Notificacoes {
  protected readonly store = inject(Store);
  protected readonly ha = haQuanto;
  protected readonly so = signal(false);
  protected readonly lista = computed(() => this.store.minhasNotificacoes().filter((n) => !this.so() || !n.readAt));
}
