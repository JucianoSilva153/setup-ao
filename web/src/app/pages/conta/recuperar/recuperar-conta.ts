import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Logo } from '../../../shared/ui-parts';
import { EMAIL } from '../conta';

@Component({
  selector: 'sa-recuperar',
  imports: [FormsModule, RouterLink, Logo],
  styleUrl: '../conta.css',
  templateUrl: 'recuperar-conta.html',
})
export class Recuperar {
  protected readonly email = signal('');
  protected readonly erro = signal('');
  protected readonly enviado = signal(false);
  protected enviar(): void {
    const ok = EMAIL.test(this.email().trim());
    this.erro.set(ok ? '' : 'Escreve um email completo, como nome@exemplo.ao.');
    this.enviado.set(ok);
  }
}
