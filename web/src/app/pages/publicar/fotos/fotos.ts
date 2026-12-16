import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '../../../core/store';
import { Ui } from '../../../core/ui';
import { Icon } from '../../../shared/icon';
import { SetupPhoto } from '../../../shared/ui-parts';
import { Envios } from '../envios';
import { RascunhoAtivo } from '../rascunho-ativo';

@Component({
  selector: 'sa-fotos',
  imports: [RouterLink, Icon, SetupPhoto],
  templateUrl: './fotos.html',
  styleUrl: './fotos.css',
})
export class Fotos {
  protected readonly store = inject(Store);
  protected readonly envios = inject(Envios);
  private readonly ui = inject(Ui);
  private readonly ativo = inject(RascunhoAtivo);
  protected readonly d = computed(() => this.ativo.d()!);

  protected escolher(e: Event): void {
    const el = e.target as HTMLInputElement;
    this.envios.juntar([...(el.files ?? [])]);
    el.value = '';
  }
  protected capa(id: string): void {
    const l = this.d().photos;
    this.store.mudarRascunho({
      photos: [...l.filter((f) => f.id === id), ...l.filter((f) => f.id !== id)],
    });
  }
  protected tirar(id: string): void {
    const { photos, items } = this.d();
    this.store.mudarRascunho({
      photos: photos.filter((f) => f.id !== id),
      items: items.map((i) => (i.pin?.photoId === id ? { ...i, pin: undefined } : i)),
    });
    this.ui.toast('Foto tirada', 'Repor', () => this.store.mudarRascunho({ photos, items }));
  }
}
