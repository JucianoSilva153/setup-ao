import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Store } from '../../../core/store';
import { Logo } from '../../../shared/ui-parts';
import { MODO_DEMO } from '../../../core/demo';
import { EMAIL } from '../conta';

@Component({
  selector: 'sa-entrar',
  imports: [FormsModule, RouterLink, Logo],
  styleUrl: '../conta.css',
  templateUrl: 'entrar.html',
})
export class Entrar {
  private readonly store = inject(Store);
  private readonly router = inject(Router);
  readonly voltar = input<string>();
  protected readonly demo = MODO_DEMO;
  protected readonly email = signal('');
  protected readonly pass = signal('');
  protected readonly erroEmail = signal('');
  protected readonly erroPass = signal('');
  protected readonly aEntrar = signal(false);

  protected async entrar(): Promise<void> {
    this.erroEmail.set(
      EMAIL.test(this.email().trim()) ? '' : 'Escreve um email completo, como nome@exemplo.ao.',
    );
    this.erroPass.set(this.pass() ? '' : 'Escreve a tua palavra-passe.');
    if (this.erroEmail() || this.erroPass()) return;
    this.aEntrar.set(true);
    const erro = await this.store.entrar(this.email(), this.pass());
    this.aEntrar.set(false);
    if (erro) this.erroPass.set(erro);
    else this.seguir();
  }
  protected como(id: string): void {
    this.store.entrarComo(id);
    this.seguir();
  }
  private seguir(): void {
    const v = this.voltar() ?? '';
    this.router.navigateByUrl(/^\/(?!\/|entrar|criar-conta)/.test(v) ? v : '/');
  }
}
