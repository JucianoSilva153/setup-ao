import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { diferencas } from '../../../core/diff';
import { kz, plural, total, totalItem } from '../../../core/format';
import { Item } from '../../../core/models';
import { Store } from '../../../core/store';
import { Ui } from '../../../core/ui';
import { Icon } from '../../../shared/icon';
import { RascunhoAtivo } from '../rascunho-ativo';

@Component({
  selector: 'sa-pecas',
  imports: [RouterLink, Icon],
  templateUrl: './pecas.html',
  styleUrl: './pecas.css',
})
export class Pecas {
  protected readonly store = inject(Store);
  private readonly ui = inject(Ui);
  private readonly ativo = inject(RascunhoAtivo);
  protected readonly kz = kz;
  protected readonly total = total;
  protected readonly totalItem = totalItem;
  protected readonly plural = plural;
  protected readonly d = computed(() => this.ativo.d()!);
  protected readonly dif = computed(() => {
    const base = this.store.version(this.d().baseVersionId ?? '');
    return base ? { base, ...diferencas(base, this.d()) } : null;
  });
  protected nova(i: Item): boolean {
    return !!this.dif()?.entrou.some((x) => x.id === i.id);
  }
  protected tirar(i: Item): void {
    const items = this.d().items;
    this.store.mudarRascunho({ items: items.filter((x) => x.id !== i.id) });
    this.ui.toast(`Tiraste «${this.store.nome(i)}»`, 'Repor', () =>
      this.store.mudarRascunho({ items }),
    );
  }
}
