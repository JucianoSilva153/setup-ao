import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { haQuanto } from '../../core/format';
import { Store } from '../../core/store';
import { PrecisaSessao } from '../../shared/precisa-sessao';
import { Avatar } from '../../shared/ui-parts';

@Component({
  selector: 'sa-notificacoes',
  imports: [RouterLink, Avatar, PrecisaSessao],
  templateUrl: 'notificacoes.html',
  styleUrl: 'notificacoes.css',
})
export class Notificacoes {
  protected readonly store = inject(Store);
  protected readonly ha = haQuanto;
  protected readonly so = signal(false);
  protected readonly lista = computed(() =>
    this.store.minhasNotificacoes().filter((n) => !this.so() || !n.readAt),
  );
}
