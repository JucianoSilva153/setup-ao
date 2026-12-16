import { Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

/** Estado vazio das telas que só fazem sentido com sessão. */
@Component({
  selector: 'sa-precisa-sessao',
  imports: [RouterLink],
  template: `<div class="sa-empty">
    <h3>{{ titulo() }}</h3>
    <p>{{ texto() }}</p>
    <div class="linha">
      <a class="sa-btn sa-btn--primary" routerLink="/entrar" [queryParams]="{ voltar: router.url }"
        >Entrar</a
      ><a class="sa-btn" routerLink="/criar-conta">Criar conta</a>
    </div>
  </div>`,
})
export class PrecisaSessao {
  protected readonly router = inject(Router);
  readonly titulo = input('Entra para continuar');
  readonly texto = input('');
}
