import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Logo } from '../../../shared/ui-parts';
import { Component, computed, inject, signal } from '@angular/core';
import { Ui } from '../../../core/ui';
import { Store } from '../../../core/store';
import { EMAIL, RESERVADOS } from '../conta';
import { semAcentos } from '../../../core/format';

@Component({
  selector: 'sa-criar-conta',
  imports: [FormsModule, RouterLink, Logo],
  styleUrl: '../conta.css',
  templateUrl: 'criar-conta.html',
})
export class CriarConta {
  private readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly ui = inject(Ui);
  protected readonly nome = signal('');
  protected readonly handle = signal('');
  protected readonly email = signal('');
  protected readonly pass = signal('');
  protected readonly tentou = signal(false);
  private tocou = false;
  private readonly erros = computed<Record<string, string>>(() => {
    const h = this.handle().trim();
    const usado = this.store.users().some((u) => u.handle === h) || RESERVADOS.includes(h);
    const temEmail = this.store
      .users()
      .some((u) => u.email.toLowerCase() === this.email().trim().toLowerCase());
    return {
      nome: this.nome().trim() ? '' : 'Escreve o teu nome.',
      handle: !/^[a-z0-9][a-z0-9._-]+[a-z0-9]$/.test(h)
        ? 'Usa 3 ou mais letras sem acentos, números, ponto ou hífen.'
        : usado
          ? 'Este nome já está ocupado.'
          : '',
      email: !EMAIL.test(this.email().trim())
        ? 'Escreve um email completo, como nome@exemplo.ao.'
        : temEmail
          ? 'Já existe uma conta com este email.'
          : '',
      pass: this.pass().length >= 8 ? '' : 'Usa pelo menos 8 caracteres.',
    };
  });
  protected erro(k: string): string {
    return this.tentou() ? this.erros()[k] : '';
  }
  protected mudarNome(v: string): void {
    this.nome.set(v);
    if (!this.tocou)
      this.handle.set(
        semAcentos(v)
          .replace(/[^a-z0-9]+/g, '.')
          .slice(0, 24)
          .replace(/^\.|\.$/g, ''),
      );
  }
  protected mudarHandle(v: string): void {
    this.tocou = true;
    this.handle.set(v.toLowerCase());
  }
  protected criar(): void {
    this.tentou.set(true);
    if (Object.values(this.erros()).some(Boolean)) return;
    this.store.registar(this.nome().trim(), this.handle().trim(), this.email().trim());
    this.ui.toast('Conta criada');
    this.router.navigate(['/perfil']);
  }
}
