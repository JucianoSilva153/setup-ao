import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { plural } from '../../core/format';
import { SetupVersion } from '../../core/models';
import { Store } from '../../core/store';
import { Ui } from '../../core/ui';
import { Icon } from '../../shared/icon';
import { PrecisaSessao } from '../../shared/precisa-sessao';
import { SetupCard } from '../../shared/setup-card';
import { SetupPhoto, Sheet } from '../../shared/ui-parts';

const existe = (v: SetupVersion | undefined): v is SetupVersion => !!v;

@Component({
  selector: 'sa-colecoes',
  imports: [FormsModule, RouterLink, Icon, PrecisaSessao, SetupCard, SetupPhoto, Sheet],
  templateUrl: 'colecoes.html',
  styleUrl: 'colecoes.css',
})
export class Colecoes {
  protected readonly store = inject(Store);
  protected readonly plural = plural;
  protected readonly nova = signal(false);
  protected readonly nome = signal('');
  protected readonly guardados = computed(() =>
    this.store
      .meusGuardados()
      .map((id) => this.store.version(id))
      .filter(existe),
  );
  protected capas(ids: string[]): SetupVersion[] {
    return ids
      .map((id) => this.store.version(id))
      .filter(existe)
      .slice(0, 4);
  }
  protected criar(): void {
    if (!this.nome().trim()) return;
    this.store.criarColecao(this.nome().trim());
    this.nome.set('');
    this.nova.set(false);
  }
}
