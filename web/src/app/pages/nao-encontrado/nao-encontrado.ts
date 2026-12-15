import { Component, RESPONSE_INIT, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'sa-nao-encontrado',
  imports: [RouterLink],
  templateUrl: 'nao-encontrado.html',
})
export class NaoEncontrado {
  readonly titulo = input('Esta página não existe');
  readonly texto = input('O endereço pode estar mal escrito, ou o setup foi apagado.');
  readonly ligacao = input<string[]>(['/']);
  readonly acao = input('Voltar ao início');
  constructor() {
    const resposta = inject(RESPONSE_INIT, { optional: true });
    if (resposta) resposta.status = 404;
  }
}
