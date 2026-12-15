import { Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { haQuanto, kz, mesAno, milhares, total } from '../../core/format';
import { Store } from '../../core/store';
import { Ui } from '../../core/ui';
import { Icon } from '../../shared/icon';
import { PrecisaSessao } from '../../shared/precisa-sessao';
import { SetupCard } from '../../shared/setup-card';
import { Avatar, FollowButton } from '../../shared/ui-parts';
import { NaoEncontrado } from '../nao-encontrado/nao-encontrado';

@Component({
  selector: 'sa-perfil',
  imports: [RouterLink, Icon, Avatar, FollowButton, SetupCard, PrecisaSessao, NaoEncontrado],
  templateUrl: 'perfil.html',
  styleUrl: 'perfil.css',
})
export class Perfil {
  protected readonly store = inject(Store);
  private readonly ui = inject(Ui);
  readonly handle = input<string>();
  protected readonly ha = haQuanto;
  protected readonly kz = kz;
  protected readonly mesAno = mesAno;
  protected readonly milhares = milhares;
  protected readonly total = total;
  protected readonly u = computed(() =>
    this.handle() ? this.store.userPorHandle(this.handle()!) : this.store.me(),
  );
  protected readonly meu = computed(() => this.u()?.id === this.store.me()?.id);
  protected readonly versoes = computed(() => (this.u() ? this.store.versoes(this.u()!.id) : []));
  constructor() {
    const t = inject(Title);
    effect(() => t.setTitle(`${this.u()?.name ?? 'Perfil'} · setups.ao`));
  }
  protected denunciar(): void {
    const u = this.u()!;
    if (this.store.exigeSessao('Entra para denunciar.'))
      this.ui.denuncia.set({
        target: 'utilizador',
        targetId: u.id,
        label: `Perfil de @${u.handle}`,
        link: `/perfil/${u.handle}`,
      });
  }
}
