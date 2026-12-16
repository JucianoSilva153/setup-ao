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
  protected readonly aCriar = signal(false);
  /** Erros que a API devolveu, já com o nome do campo do formulário. */
  private readonly daApi = signal<Record<string, string>>({});
  private tocou = false;
  private readonly erros = computed<Record<string, string>>(() => {
    const h = this.handle().trim();
    const usado = RESERVADOS.includes(h);
    const api = this.daApi();
    return {
      nome: this.nome().trim() ? '' : 'Escreve o teu nome.',
      geral: api['geral'] ?? '',
      handle: !/^[a-z0-9][a-z0-9._-]+[a-z0-9]$/.test(h)
        ? 'Usa 3 ou mais letras sem acentos, números, ponto ou hífen.'
        : usado
          ? 'Este nome já está ocupado.'
          : (api['handle'] ?? ''),
      email: !EMAIL.test(this.email().trim())
        ? 'Escreve um email completo, como nome@exemplo.ao.'
        : (api['email'] ?? ''),
      pass: this.pass().length >= 8 ? (api['pass'] ?? '') : 'Usa pelo menos 8 caracteres.',
    };
  });
  protected erro(k: string): string {
    return this.tentou() ? this.erros()[k] : '';
  }
  protected erroGeral(): string {
    return this.erros()['geral'];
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
  protected async criar(): Promise<void> {
    this.tentou.set(true);
    this.daApi.set({});
    if (Object.values(this.erros()).some(Boolean) || this.aCriar()) return;
    this.aCriar.set(true);
    const r = await this.store.registar(
      this.nome().trim(),
      this.handle().trim(),
      this.email().trim(),
      this.pass(),
    );
    this.aCriar.set(false);
    if (Object.keys(r).length) {
      this.daApi.set(campos(r));
      return;
    }
    this.ui.toast('Conta criada');
    this.router.navigate(['/perfil']);
  }
}

/** Passa os erros da API (campos do pedido ou códigos do Identity) para os campos da tela. */
function campos(r: Record<string, string>): Record<string, string> {
  const o: Record<string, string> = {};
  for (const [k, v] of Object.entries(r)) {
    const c = k.toLowerCase();
    if (c === 'duplicateemail') o['email'] = 'Já existe uma conta com este email.';
    else if (c.includes('email')) o['email'] ??= v;
    else if (c.includes('password')) o['pass'] ??= v;
    else if (c.includes('handle') || c.includes('username')) o['handle'] ??= v;
    else if (c.includes('name')) o['nome'] ??= v;
    else o['geral'] ??= v;
  }
  return o;
}
