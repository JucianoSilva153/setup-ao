import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Draft, NICHOS } from '../../../core/models';
import { Store } from '../../../core/store';
import { RascunhoAtivo } from '../rascunho-ativo';

@Component({
  selector: 'sa-detalhes',
  imports: [FormsModule, RouterLink],
  templateUrl: './detalhes.html',
})
export class Detalhes {
  private readonly store = inject(Store);
  private readonly ativo = inject(RascunhoAtivo);
  protected readonly nichos = NICHOS;
  protected readonly d = computed(() => this.ativo.d()!);
  protected por(x: Partial<Draft>): void {
    this.store.mudarRascunho(x);
  }
  protected etiquetas(e: Event): void {
    const l = (e.target as HTMLInputElement).value
      .split(',')
      .map((t) => t.trim().toLowerCase().slice(0, 24))
      .filter(Boolean);
    this.por({ tags: [...new Set(l)].slice(0, 6) });
  }
}
