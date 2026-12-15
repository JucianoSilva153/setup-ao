import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { diferencas } from '../../core/diff';
import { delta, kz, mesAno, total, totalItem } from '../../core/format';
import { Store } from '../../core/store';
import { Icon } from '../../shared/icon';
import { SetupPhoto } from '../../shared/ui-parts';
import { NaoEncontrado } from '../nao-encontrado/nao-encontrado';

@Component({
  selector: 'sa-comparar',
  imports: [RouterLink, Icon, SetupPhoto, NaoEncontrado],
  templateUrl: 'comparar.html',
  styleUrl: 'comparar.css',
})
export class Comparar {
  protected readonly store = inject(Store);
  private readonly router = inject(Router);
  readonly handle = input.required<string>();
  readonly a = input<string>();
  readonly b = input<string>();
  protected readonly kz = kz;
  protected readonly delta = delta;
  protected readonly mesAno = mesAno;
  protected readonly total = total;
  protected readonly totalItem = totalItem;
  protected readonly versoes = computed(() => {
    const u = this.store.userPorHandle(this.handle());
    return u ? this.store.versoes(u.id) : [];
  });
  protected readonly va = computed(
    () =>
      this.versoes().find((v) => v.n === Number(this.a())) ??
      this.versoes().at(-2) ??
      this.versoes()[0],
  );
  protected readonly vb = computed(
    () => this.versoes().find((v) => v.n === Number(this.b())) ?? this.versoes().at(-1),
  );
  protected readonly d = computed(() => (this.vb() ? diferencas(this.va(), this.vb()!) : null));
  protected readonly grupos = computed(() => {
    const d = this.d();
    return d
      ? [
          { nome: 'Entrou', sinal: '+', itens: d.entrou },
          { nome: 'Saiu', sinal: '−', itens: d.saiu },
          { nome: 'Mantém-se', sinal: '=', itens: d.mantem },
        ]
      : [];
  });
  protected escolher(k: string, e: Event): void {
    const queryParams = {
      a: this.va()!.n,
      b: this.vb()!.n,
      [k]: (e.target as HTMLSelectElement).value,
    };
    this.router.navigate([], { queryParams, replaceUrl: true });
  }
}
