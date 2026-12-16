import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Api } from '../../../core/api';
import { Ui } from '../../../core/ui';
import { Logo } from '../../../shared/ui-parts';
import { EMAIL } from '../conta';

/**
 * Dois passos na mesma tela: pedir o link (só email) e, ao abrir o link do email
 * (`?email=…&token=…`), escolher a palavra-passe nova.
 */
@Component({
  selector: 'sa-recuperar',
  imports: [FormsModule, RouterLink, Logo],
  styleUrl: '../conta.css',
  templateUrl: 'recuperar-conta.html',
})
export class Recuperar {
  private readonly api = inject(Api);
  private readonly ui = inject(Ui);
  private readonly router = inject(Router);
  /** Vêm do link do email. */
  readonly token = input<string>();
  readonly emailLink = input<string>(undefined, { alias: 'email' });

  protected readonly email = signal('');
  protected readonly pass = signal('');
  protected readonly erro = signal('');
  protected readonly enviado = signal(false);
  protected readonly aEnviar = signal(false);

  protected async enviar(): Promise<void> {
    const ok = EMAIL.test(this.email().trim());
    this.erro.set(ok ? '' : 'Escreve um email completo, como nome@exemplo.ao.');
    if (!ok || this.aEnviar()) return;
    this.aEnviar.set(true);
    try {
      await firstValueFrom(this.api.recuperar(this.email().trim()));
      this.enviado.set(true);
    } catch (e) {
      this.erro.set(problema(e, 'Não foi possível enviar o link. Tenta de novo.'));
    } finally {
      this.aEnviar.set(false);
    }
  }

  protected async redefinir(): Promise<void> {
    if (this.pass().length < 8) return this.erro.set('Usa pelo menos 8 caracteres.');
    if (this.aEnviar()) return;
    this.aEnviar.set(true);
    try {
      await firstValueFrom(this.api.redefinir(this.emailLink() ?? '', this.token()!, this.pass()));
      this.ui.toast('Palavra-passe mudada. Já podes entrar.');
      this.router.navigate(['/entrar']);
    } catch (e) {
      this.erro.set(problema(e, 'O link expirou ou já foi usado. Pede outro.'));
    } finally {
      this.aEnviar.set(false);
    }
  }
}

function problema(e: unknown, omissao: string): string {
  const r = e as { status?: number; error?: { errors?: Record<string, string[]>; detail?: string } };
  if (r.status === 0) return 'Sem ligação. Tenta de novo.';
  const primeiro = r.error?.errors ? Object.values(r.error.errors)[0]?.[0] : undefined;
  return primeiro ?? r.error?.detail ?? omissao;
}
