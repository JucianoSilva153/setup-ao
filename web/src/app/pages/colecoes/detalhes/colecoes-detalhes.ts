import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Icon } from '../../../shared/icon';
import { SetupCard } from '../../../shared/setup-card';
import { Sheet } from '../../../shared/ui-parts';
import { Store } from '../../../core/store';
import { Ui } from '../../../core/ui';
import { plural } from '../../../core/format';
import { SetupVersion } from '../../../core/models';

const existe = (v: SetupVersion | undefined): v is SetupVersion => !!v;

@Component({
  selector: 'sa-colecao-detalhe',
  imports: [FormsModule, RouterLink, Icon, SetupCard, Sheet],
  templateUrl: 'colecoes-detalhes.html',
  styleUrl: 'colecoes-detalhes.css',
})
export class ColecaoDetalhe {
  protected readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly ui = inject(Ui);
  readonly id = input.required<string>();
  protected readonly plural = plural;
  protected readonly nome = signal('');
  protected readonly modo = signal<'nome' | 'apagar' | null>(null);
  protected readonly c = computed(() =>
    this.store.minhasColecoes().find((x) => x.id === this.id()),
  );
  protected readonly versoes = computed(() =>
    (this.c()?.versionIds ?? []).map((id) => this.store.version(id)).filter(existe),
  );
  protected renomear(): void {
    if (!this.nome().trim()) return;
    this.store.renomearColecao(this.id(), this.nome().trim());
    this.modo.set(null);
  }
  protected apagar(): void {
    this.modo.set(null);
    this.store.apagarColecao(this.id());
    this.ui.toast('Coleção apagada');
    this.router.navigate(['/colecoes']);
  }
}
