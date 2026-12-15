import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { haQuanto, plural } from '../../core/format';
import { Comment } from '../../core/models';
import { Store } from '../../core/store';
import { Avatar } from '../../shared/ui-parts';

@Component({
  selector: 'sa-perguntas',
  imports: [RouterLink, Avatar],
  templateUrl: 'perguntas.html',
  styleUrl: 'perguntas.css',
})
export class Perguntas {
  protected readonly store = inject(Store);
  private readonly router = inject(Router);
  readonly estado = input<string>();
  readonly tema = input<string>();
  protected readonly ha = haQuanto;
  protected readonly plural = plural;
  protected readonly respondidas = computed(() => this.estado() === 'respondidas');
  protected readonly temas = computed(() => [
    ...new Set(this.store.perguntas().map((p) => p.tema)),
  ]);
  protected readonly lista = computed(() =>
    this.store
      .perguntas()
      .filter(
        (p) =>
          !!p.comment.helpfulReplyId === this.respondidas() &&
          (!this.tema() || p.tema === this.tema()),
      ),
  );
  protected querem(c: Comment): string {
    const n = c.baseFollowers + c.followers.length;
    return n ? ` · mais ${n} ${n === 1 ? 'pessoa quer' : 'pessoas querem'} saber` : '';
  }
  protected ir(queryParams: Record<string, string | null>): void {
    this.router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl: true });
  }
}
