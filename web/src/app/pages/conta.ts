import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { semAcentos } from '../core/format';
import { Store } from '../core/store';
import { Ui } from '../core/ui';
import { Logo } from '../shared/ui-parts';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Primeiros segmentos de endereço já usados pela app (ver app.routes.ts). */
const RESERVADOS = ['perguntas', 'colecoes', 'notificacoes', 'perfil', 'definicoes', 'entrar', 'criar-conta', 'recuperar', 'publicar', 'admin', 'api'];

@Component({
  selector: 'sa-entrar',
  imports: [FormsModule, RouterLink, Logo],
  styleUrl: './conta.css',
  template: `
    <div class="folha"><sa-logo />
      <h1 class="titulo">Entrar</h1>
      <button type="button" class="sa-btn" (click)="como('joao.s')">Continuar com Google</button>
      <span class="ou">ou com email</span>
      <form class="pilha" (ngSubmit)="entrar()" novalidate>
        <div><label class="rotulo" for="e">Email</label><input id="e" name="email" type="email" class="campo" autocomplete="email" inputmode="email" [(ngModel)]="email" [attr.aria-invalid]="!!erroEmail() || null" aria-describedby="ee" /><p id="ee" class="erro" aria-live="polite">{{ erroEmail() }}</p></div>
        <div><div class="entre"><label class="rotulo" for="p">Palavra-passe</label><a class="elo" routerLink="/recuperar">Esqueci-me</a></div><input id="p" name="pass" type="password" class="campo" autocomplete="current-password" [(ngModel)]="pass" [attr.aria-invalid]="!!erroPass() || null" aria-describedby="ep" /><p id="ep" class="erro" aria-live="polite">{{ erroPass() }}</p></div>
        <button class="sa-btn sa-btn--primary" [disabled]="aEntrar()">{{ aEntrar() ? 'A entrar' : 'Entrar' }}</button>
      </form>
      <p class="pequeno">Ainda não tens conta? <a class="elo" routerLink="/criar-conta">Criar conta</a></p>
      <div class="demo"><b>Contas de exemplo</b><span class="mudo">Nada sai deste browser. Não uses a tua palavra-passe verdadeira.</span>
        <div class="linha linha--quebra"><button type="button" class="sa-chip" (click)="como('joao.s')">João</button><button type="button" class="sa-chip" (click)="como('nelson.dev')">Nelson</button><button type="button" class="sa-chip" (click)="como('equipa')">Equipa (admin)</button></div></div>
    </div>`,
})
export class Entrar {
  private readonly store = inject(Store);
  private readonly router = inject(Router);
  readonly voltar = input<string>();
  protected readonly email = signal('');
  protected readonly pass = signal('');
  protected readonly erroEmail = signal('');
  protected readonly erroPass = signal('');
  protected readonly aEntrar = signal(false);

  protected entrar(): void {
    this.erroEmail.set(EMAIL.test(this.email().trim()) ? '' : 'Escreve um email completo, como nome@exemplo.ao.');
    this.erroPass.set(this.pass() ? '' : 'Escreve a tua palavra-passe.');
    if (this.erroEmail() || this.erroPass()) return;
    this.aEntrar.set(true);
    // Simula a espera da rede.
    setTimeout(() => {
      this.aEntrar.set(false);
      if (this.store.entrar(this.email())) this.seguir();
      else this.erroPass.set('O email ou a palavra-passe não estão certos.');
    }, 500);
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

@Component({
  selector: 'sa-criar-conta',
  imports: [FormsModule, RouterLink, Logo],
  styleUrl: './conta.css',
  template: `
    <div class="folha"><sa-logo />
      <div><h1 class="titulo">Criar conta</h1><p class="mudo">Publica o teu setup e guarda os que te inspiram.</p></div>
      <form class="pilha" (ngSubmit)="criar()" novalidate>
        <div><label class="rotulo" for="n">Nome</label><input id="n" name="nome" class="campo" maxlength="60" autocomplete="name" [ngModel]="nome()" (ngModelChange)="mudarNome($event)" [attr.aria-invalid]="!!erro('nome') || null" aria-describedby="en" /><p id="en" class="erro">{{ erro('nome') }}</p></div>
        <div><label class="rotulo" for="h">Nome de utilizador</label><div class="prefixo"><span class="mono mudo">setups.ao/</span><input id="h" name="handle" class="campo mono" maxlength="24" autocapitalize="none" autocomplete="username" [ngModel]="handle()" (ngModelChange)="mudarHandle($event)" [attr.aria-invalid]="!!erro('handle') || null" aria-describedby="eh" /></div><p id="eh" class="erro">{{ erro('handle') }}</p></div>
        <div><label class="rotulo" for="m">Email</label><input id="m" name="email" type="email" class="campo" autocomplete="email" [(ngModel)]="email" [attr.aria-invalid]="!!erro('email') || null" aria-describedby="em" /><p id="em" class="erro">{{ erro('email') }}</p></div>
        <div><label class="rotulo" for="w">Palavra-passe</label><input id="w" name="pass" type="password" class="campo" autocomplete="new-password" [(ngModel)]="pass" [attr.aria-invalid]="!!erro('pass') || null" aria-describedby="ew" /><p id="ew" class="erro">{{ erro('pass') }}</p><p class="mudo pequeno">Pelo menos 8 caracteres. Na demonstração não é guardada, por isso usa uma inventada.</p></div>
        <button class="sa-btn sa-btn--primary">Criar conta</button>
      </form>
      <p class="pequeno">Já tens conta? <a class="elo" routerLink="/entrar">Entrar</a></p>
    </div>`,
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
    const temEmail = this.store.users().some((u) => u.email.toLowerCase() === this.email().trim().toLowerCase());
    return {
      nome: this.nome().trim() ? '' : 'Escreve o teu nome.',
      handle: !/^[a-z0-9][a-z0-9._-]+[a-z0-9]$/.test(h) ? 'Usa 3 ou mais letras sem acentos, números, ponto ou hífen.' : usado ? 'Este nome já está ocupado.' : '',
      email: !EMAIL.test(this.email().trim()) ? 'Escreve um email completo, como nome@exemplo.ao.' : temEmail ? 'Já existe uma conta com este email.' : '',
      pass: this.pass().length >= 8 ? '' : 'Usa pelo menos 8 caracteres.',
    };
  });
  protected erro(k: string): string { return this.tentou() ? this.erros()[k] : ''; }
  protected mudarNome(v: string): void {
    this.nome.set(v);
    if (!this.tocou) this.handle.set(semAcentos(v).replace(/[^a-z0-9]+/g, '.').slice(0, 24).replace(/^\.|\.$/g, ''));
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

@Component({
  selector: 'sa-recuperar',
  imports: [FormsModule, RouterLink, Logo],
  styleUrl: './conta.css',
  template: `
    <div class="folha"><sa-logo /><h1 class="titulo">Recuperar palavra-passe</h1>
      @if (enviado()) { <div class="sa-alert sa-alert--success" role="status">Se houver conta com {{ email() }}, enviámos um link que vale 1 hora. (Simulado: nenhum email foi enviado.)</div> }
      @else {
        <form class="pilha" (ngSubmit)="enviar()" novalidate><div><label class="rotulo" for="r">Email da conta</label><input id="r" name="email" type="email" class="campo" autocomplete="email" [(ngModel)]="email" [attr.aria-invalid]="!!erro() || null" aria-describedby="er" /><p id="er" class="erro">{{ erro() }}</p></div><button class="sa-btn sa-btn--primary">Enviar link</button></form>
      }
      <p><a class="elo" routerLink="/entrar">Voltar a entrar</a></p></div>`,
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
