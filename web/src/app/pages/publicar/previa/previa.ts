import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SetupVersion } from '../../../core/models';
import { Store } from '../../../core/store';
import { SetupCard } from '../../../shared/setup-card';
import { RascunhoAtivo } from '../rascunho-ativo';

@Component({
  selector: 'sa-previa',
  imports: [RouterLink, SetupCard],
  templateUrl: './previa.html',
  styles: `
    .previa {
      max-width: 420px;
    }
  `,
})
export class Previa {
  private readonly store = inject(Store);
  private readonly ativo = inject(RascunhoAtivo);
  protected readonly d = computed(() => this.ativo.d()!);
  protected readonly v = computed<SetupVersion>(() => {
    const d = this.d();
    return {
      id: 'previa',
      userId: this.store.me()!.id,
      n: d.n,
      title: d.title || 'Sem título',
      change: d.change,
      description: d.description,
      nicho: d.nicho,
      location: d.location,
      tags: d.tags,
      createdAt: d.savedAt,
      items: d.items,
      photos: d.photos,
      base: { gosto: 0, inspirador: 0, guardados: 0 },
    };
  });
}
