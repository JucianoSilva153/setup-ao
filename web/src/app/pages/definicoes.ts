import { Component, afterNextRender, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { User } from '../core/models';
import { Store } from '../core/store';
import { Ui } from '../core/ui';
import { PrecisaSessao } from '../shared/precisa-sessao';
import { Sheet } from '../shared/ui-parts';
import { Tema, ThemeService } from '../theme';

@Component({
  selector: 'sa-definicoes',
  imports: [FormsModule, PrecisaSessao, Sheet],
  template: `
    <div class="pagina pagina--estreita pilha">
      <h1>Definições</h1>
      @if (store.me(); as me) {
        <form class="painel pilha" (ngSubmit)="guardar()">
          <h2 class="subtitulo">Perfil</h2>
          <div><label class="rotulo" for="d-nome">Nome</label><input id="d-nome" name="nome" class="campo" maxlength="60" autocomplete="name" [(ngModel)]="nome" [attr.aria-invalid]="!nome().trim() || null" />@if (!nome().trim()) { <p class="erro">Escreve o teu nome.</p> }</div>
          <div><label class="rotulo" for="d-bio">Bio</label><textarea id="d-bio" name="bio" class="campo" rows="2" maxlength="160" [(ngModel)]="bio"></textarea><p class="mudo pequeno">{{ bio().length }} de 160</p></div>
          <div><label class="rotulo" for="d-loc">Localização (opcional)</label><input id="d-loc" name="loc" class="campo" maxlength="60" placeholder="Ex.: Luanda" [(ngModel)]="location" /><p class="mudo pequeno">Fica pública no teu perfil. A cidade chega, não ponhas a morada.</p></div>
          <div class="linha"><button class="sa-btn sa-btn--primary" [disabled]="!nome().trim()">Guardar perfil</button></div>
        </form>
      } @else { <sa-precisa-sessao titulo="Entra para editar o teu perfil" /> }

      <section class="painel pilha"><h2 class="subtitulo">Tema</h2>
        <div class="linha linha--quebra">@for (t of temas; track t.nome) { <button type="button" class="sa-chip" [attr.aria-pressed]="escolhido() === t.v" (click)="mudarTema(t.v)">{{ t.nome }}</button> }</div></section>

      @if (store.me(); as me) {
        <section class="painel"><h2 class="subtitulo">Emails</h2><p class="mudo pequeno">As notificações dentro do site aparecem sempre.</p>
          @for (p of prefs; track p.k) { <label class="marca pref"><input type="checkbox" [checked]="me.emailPrefs[p.k]" (change)="pref(me, p.k)" />{{ p.nome }}</label> }</section>
        <section class="painel linha"><span class="cresce"><b>Sessão</b><br /><span class="mudo pequeno">{{ me.email }}</span></span><button type="button" class="sa-btn" (click)="sair()">Sair</button></section>
      }

      <section class="painel pilha demo"><div><h2 class="subtitulo">Demonstração</h2><p class="mudo pequeno">Só existe nesta versão com dados de exemplo. Muda de conta para veres cada papel.</p></div>
        <div class="linha linha--quebra">
          @for (c of contas; track c.id) { <button type="button" class="sa-chip" [attr.aria-pressed]="(store.me()?.id ?? '') === c.id" (click)="conta(c.id)">{{ c.nome }}</button> }
        </div>
        <div><button type="button" class="sa-btn" (click)="confirmar.set(true)">Repor dados de exemplo</button></div></section>
    </div>
    @if (confirmar()) { <sa-sheet titulo="Repor dados de exemplo" (fechou)="confirmar.set(false)"><p>Tudo o que publicaste, comentaste ou guardaste neste browser desaparece.</p><button type="button" class="sa-btn sa-btn--danger" (click)="repor()">Repor dados</button></sa-sheet> }`,
  styles: `.pref { min-height: var(--size-touch); border-bottom: 1px solid var(--line-soft); } .pref:last-child { border: 0; } .demo { border-style: dashed; border-color: var(--line-strong); } p.pequeno { margin-top: var(--space-1); }`,
})
export class Definicoes {
  protected readonly store = inject(Store);
  private readonly ui = inject(Ui);
  private readonly tema = inject(ThemeService);
  private readonly router = inject(Router);
  protected readonly temas: { nome: string; v: Tema | null }[] = [{ nome: 'Igual ao sistema', v: null }, { nome: 'Claro', v: 'light' }, { nome: 'Escuro', v: 'dark' }];
  protected readonly prefs = [
    { k: 'conversa', nome: 'Comentários e respostas' }, { k: 'reacoes', nome: 'Reações e seguidores' }, { k: 'resumo', nome: 'Resumo semanal de quem sigo' },
  ] as const;
  protected readonly contas = [
    { id: 'joao.s', nome: 'João (utilizador)' }, { id: 'nelson.dev', nome: 'Nelson (autor)' }, { id: 'equipa', nome: 'Equipa (admin)' }, { id: '', nome: 'Visitante' },
  ];
  protected readonly nome = linkedSignal(() => this.store.me()?.name ?? '');
  protected readonly bio = linkedSignal(() => this.store.me()?.bio ?? '');
  protected readonly location = linkedSignal(() => this.store.me()?.location ?? '');
  protected readonly escolhido = signal<Tema | null>(null);
  protected readonly confirmar = signal(false);

  constructor() {
    afterNextRender(() => this.escolhido.set((document.documentElement.dataset['theme'] as Tema | undefined) ?? null));
  }
  protected guardar(): void {
    if (!this.nome().trim()) return;
    this.store.atualizarPerfil({ name: this.nome().trim(), bio: this.bio().trim(), location: this.location().trim() });
    this.ui.toast('Perfil guardado');
  }
  protected mudarTema(t: Tema | null): void {
    this.tema.definir(t);
    this.escolhido.set(t);
  }
  protected pref(me: User, k: keyof User['emailPrefs']): void {
    this.store.atualizarPerfil({ emailPrefs: { ...me.emailPrefs, [k]: !me.emailPrefs[k] } });
  }
  protected sair(): void {
    this.store.sair();
    this.ui.toast('Saíste da conta');
    this.router.navigate(['/']);
  }
  protected conta(id: string): void {
    if (id) this.store.entrarComo(id);
    else this.store.sair();
  }
  protected repor(): void {
    this.confirmar.set(false);
    this.store.repor();
    this.ui.toast('Dados de exemplo repostos');
  }
}
