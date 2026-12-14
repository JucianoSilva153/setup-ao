import { Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { haQuanto, kz, mesAno, milhares, total } from '../core/format';
import { Store } from '../core/store';
import { Ui } from '../core/ui';
import { Icon } from '../shared/icon';
import { PrecisaSessao } from '../shared/precisa-sessao';
import { SetupCard } from '../shared/setup-card';
import { Avatar, FollowButton } from '../shared/ui-parts';
import { NaoEncontrado } from './nao-encontrado';

@Component({
  selector: 'sa-perfil',
  imports: [RouterLink, Icon, Avatar, FollowButton, SetupCard, PrecisaSessao, NaoEncontrado],
  template: `
    @if (u(); as u) {
      <div class="pagina perfil">
        <header>
          <sa-avatar [user]="u" [size]="72" />
          <div class="cresce"><h1 class="titulo">{{ u.name }}</h1><p class="mono mudo pequeno">&#64;{{ u.handle }}@if (u.location) { · {{ u.location }} }</p></div>
          <div class="linha botoes">
            @if (meu()) { <a class="sa-btn" routerLink="/definicoes"><sa-icon name="definicoes" [size]="16" />Editar perfil</a> }
            @else { <sa-follow [user]="u" [sm]="false" /><button type="button" class="sa-icon-btn" aria-label="Denunciar utilizador" (click)="denunciar()"><sa-icon name="denunciar" /></button> }
          </div>
        </header>
        @if (u.bio) { <p class="bio">{{ u.bio }}</p> }
        <dl class="numeros"><div><dd class="mono">{{ milhares(store.seguidores(u.id)) }}</dd><dt>seguidores</dt></div><div><dd class="mono">{{ versoes().length }}</dd><dt>{{ versoes().length === 1 ? 'versão' : 'versões' }}</dt></div><div><dd class="mono">{{ store.respostasUteis(u.id) }}</dd><dt>respostas úteis</dt></div></dl>

        @if (meu()) {
          @if (store.rascunho(); as r) { <a class="painel linha rasc" routerLink="/publicar"><span class="cresce"><b>Rascunho da v{{ r.n }}</b><br /><span class="mudo pequeno">guardado {{ ha(r.savedAt) }}, {{ r.items.length }} peças</span></span><span class="sa-btn sa-btn--sm">Continuar</span></a> }
          <nav class="atalhos" aria-label="A tua conta"><a routerLink="/colecoes"><sa-icon name="colecoes" />Coleções</a><a routerLink="/perguntas"><sa-icon name="comentar" />Perguntas</a><a routerLink="/definicoes"><sa-icon name="definicoes" />Definições</a>@if (u.role === 'admin') { <a routerLink="/admin"><sa-icon name="escudo" />Administração</a> }</nav>
        }

        <div class="corpo">
          <section><h2 class="subtitulo">O setup</h2>
            @if (versoes().at(-1); as v) { <sa-setup-card [v]="v" /> }
            @else { <div class="sa-empty"><h3>{{ meu() ? 'Publica o teu setup' : 'Ainda não publicou' }}</h3><p>{{ meu() ? 'Uma foto e as peças principais chegam para começar.' : 'Segue para saberes quando publicar.' }}</p>@if (meu()) { <a class="sa-btn sa-btn--primary" routerLink="/publicar">Publicar setup</a> }</div> }
          </section>
          @if (versoes().length) { <section><h2 class="subtitulo">Versões</h2><ol>
            @for (v of versoes().slice().reverse(); track v.id) { <li><a [routerLink]="['/', u.handle, 'v' + v.n]"><span class="sa-version" [class.sa-version--new]="$first">v{{ v.n }}</span><span class="cresce">{{ v.change }}<small class="mudo">{{ mesAno(v.createdAt) }}</small></span><span class="mono pequeno">{{ kz(total(v.items)) }}</span></a></li> }</ol>
            @if (meu()) { <a class="sa-btn sa-btn--primary nova" routerLink="/publicar">Nova versão</a> }</section> }
        </div>
      </div>
    } @else if (!handle()) { <div class="pagina"><sa-precisa-sessao titulo="O teu perfil fica aqui" texto="Entra para publicares o teu setup e acompanhares quem segues." /></div> }
    @else { <sa-nao-encontrado titulo="Este perfil não existe" texto="Confirma o nome de utilizador." /> }`,
  styles: `
    .perfil { max-width: 920px; display: flex; flex-direction: column; gap: var(--space-5); } header { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3) var(--space-4); }
    .bio { max-width: 62ch; } .numeros { display: flex; gap: var(--space-8); } .numeros dd { font-size: 18px; font-weight: 500; } .numeros dt { font-size: 12px; color: var(--ink-muted); }
    .atalhos { display: flex; flex-wrap: wrap; gap: var(--space-2); } .atalhos a { flex: 1 1 130px; min-height: 48px; display: flex; align-items: center; gap: var(--space-2); padding: 0 var(--space-3); border: 1px solid var(--line); border-radius: var(--radius-md); background: var(--surface); font: 600 13px/18px var(--font-sans); }
    .corpo { display: grid; gap: var(--space-6); } .corpo h2 { margin-bottom: var(--space-3); }
    li a { display: flex; align-items: center; gap: var(--space-3); min-height: 56px; border-bottom: 1px solid var(--line-soft); font-size: 14px; } small { display: block; font-size: 12px; } .nova { margin-top: var(--space-4); }
    @media (min-width: 900px) { .corpo { grid-template-columns: 380px 1fr; } }
  `,
})
export class Perfil {
  protected readonly store = inject(Store);
  private readonly ui = inject(Ui);
  readonly handle = input<string>();
  protected readonly ha = haQuanto;
  protected readonly kz = kz;
  protected readonly mesAno = mesAno;
  protected readonly milhares = milhares;
  protected readonly total = total;
  protected readonly u = computed(() => (this.handle() ? this.store.userPorHandle(this.handle()!) : this.store.me()));
  protected readonly meu = computed(() => this.u()?.id === this.store.me()?.id);
  protected readonly versoes = computed(() => (this.u() ? this.store.versoes(this.u()!.id) : []));
  constructor() {
    const t = inject(Title);
    effect(() => t.setTitle(`${this.u()?.name ?? 'Perfil'} · setups.ao`));
  }
  protected denunciar(): void {
    const u = this.u()!;
    if (this.store.exigeSessao('Entra para denunciar.')) this.ui.denuncia.set({ target: 'utilizador', targetId: u.id, label: `Perfil de @${u.handle}`, link: `/perfil/${u.handle}` });
  }
}
