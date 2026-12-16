import { Injectable, inject, linkedSignal, signal, untracked } from '@angular/core';
import { Draft } from '../../core/models';
import { Store } from '../../core/store';

/**
 * Rascunho que as telas de publicar mostram. Ao publicar, o rascunho deixa de existir antes
 * de a navegação acabar; enquanto `aPublicar` estiver ligado, fica visível o último, para a
 * moldura não saltar para "Como queres começar?" a meio.
 */
@Injectable()
export class RascunhoAtivo {
  private readonly store = inject(Store);
  readonly aPublicar = signal(false);
  readonly d = linkedSignal<Draft | undefined, Draft | undefined>({
    source: this.store.rascunho,
    computation: (d, anterior) => d ?? (untracked(this.aPublicar) ? anterior?.value : undefined),
  });
}
