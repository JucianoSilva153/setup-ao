import { Component, afterNextRender, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { User } from '../../core/models';
import { Store } from '../../core/store';
import { Ui } from '../../core/ui';
import { PrecisaSessao } from '../../shared/precisa-sessao';
import { Sheet } from '../../shared/ui-parts';
import { Tema, ThemeService } from '../../theme';
import { MODO_DEMO } from '../../core/demo';

@Component({
  selector: 'sa-definicoes',
  imports: [FormsModule, PrecisaSessao, Sheet],
  templateUrl: 'definicoes.html',
  styleUrl: 'definicoes.css',
})
export class Definicoes {
  protected readonly store = inject(Store);
  private readonly ui = inject(Ui);
  private readonly tema = inject(ThemeService);
  private readonly router = inject(Router);
  protected readonly demo = MODO_DEMO;
  protected readonly temas: { nome: string; v: Tema | null }[] = [
    { nome: 'Igual ao sistema', v: null },
    { nome: 'Claro', v: 'light' },
    { nome: 'Escuro', v: 'dark' },
  ];
  protected readonly prefs = [
    { k: 'conversa', nome: 'Comentários e respostas' },
    { k: 'reacoes', nome: 'Reações e seguidores' },
    { k: 'resumo', nome: 'Resumo diário das versões novas de quem sigo' },
  ] as const;
  protected readonly contas = [
    { id: 'joao.s', nome: 'João (utilizador)' },
    { id: 'nelson.dev', nome: 'Nelson (autor)' },
    { id: 'equipa', nome: 'Equipa (admin)' },
    { id: '', nome: 'Visitante' },
  ];
  protected readonly nome = linkedSignal(() => this.store.me()?.name ?? '');
  protected readonly bio = linkedSignal(() => this.store.me()?.bio ?? '');
  protected readonly location = linkedSignal(() => this.store.me()?.location ?? '');
  protected readonly escolhido = signal<Tema | null>(null);
  protected readonly confirmar = signal(false);

  constructor() {
    afterNextRender(() =>
      this.escolhido.set((document.documentElement.dataset['theme'] as Tema | undefined) ?? null),
    );
  }
  protected async guardar(): Promise<void> {
    if (!this.nome().trim()) return;
    const erros = await this.store.atualizarPerfil({
      name: this.nome().trim(),
      bio: this.bio().trim(),
      location: this.location().trim(),
    });
    const primeiro = Object.values(erros)[0];
    this.ui.toast(primeiro ?? 'Perfil guardado');
  }
  protected mudarTema(t: Tema | null): void {
    this.tema.definir(t);
    this.escolhido.set(t);
  }
  protected async pref(me: User, k: keyof User['emailPrefs']): Promise<void> {
    const erros = await this.store.atualizarPerfil({
      emailPrefs: { ...me.emailPrefs, [k]: !me.emailPrefs[k] },
    });
    const primeiro = Object.values(erros)[0];
    if (primeiro) this.ui.toast(primeiro);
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
