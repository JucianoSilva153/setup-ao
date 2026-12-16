import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { diferencas } from '../../../core/diff';
import { delta, kz, total } from '../../../core/format';
import { Store } from '../../../core/store';
import { Ui } from '../../../core/ui';
import { Icon } from '../../../shared/icon';
import { Envios } from '../envios';
import { RascunhoAtivo } from '../rascunho-ativo';

@Component({
  selector: 'sa-rever',
  imports: [RouterLink, Icon],
  templateUrl: './rever.html',
})
export class Rever {
  private readonly store = inject(Store);
  private readonly ativo = inject(RascunhoAtivo);
  protected readonly envios = inject(Envios);
  private readonly router = inject(Router);
  private readonly ui = inject(Ui);
  protected readonly kz = kz;
  protected readonly delta = delta;
  protected readonly total = total;
  protected readonly d = computed(() => this.ativo.d()!);
  protected readonly dif = computed(() => {
    const base = this.store.version(this.d().baseVersionId ?? '');
    return base ? diferencas(base, this.d()) : null;
  });
  protected readonly falta = computed(() => {
    const d = this.d();
    return [
      { ok: d.photos.length, texto: 'Junta pelo menos uma foto', rota: 'fotos' },
      {
        ok: this.envios.aEnviar().length || d.photos.every((f) => f.imageId),
        texto: 'Há fotos por enviar: toca em «Enviar de novo»',
        rota: 'fotos',
      },
      { ok: d.items.length, texto: 'Junta pelo menos uma peça', rota: 'pecas' },
      { ok: d.title.trim(), texto: 'Escreve o título', rota: 'detalhes' },
      { ok: d.n === 1 || d.change.trim(), texto: 'Diz o que mudou nesta versão', rota: 'detalhes' },
    ].filter((x) => !x.ok);
  });

  protected async publicar(): Promise<void> {
    if (this.falta().length || this.ativo.aPublicar()) return;
    const handle = this.store.me()!.handle;
    // Publicar apaga o rascunho; com `aPublicar` ligado, estas telas continuam a mostrar o
    // último até a página do setup abrir (que pode demorar a carregar em rede lenta).
    this.ativo.aPublicar.set(true);
    const v = await this.store.publicar();
    if (!v) {
      this.ativo.aPublicar.set(false);
      return;
    }
    await this.router.navigate(['/', handle]);
    this.ui.toast(`v${v.n} publicada`, 'Partilhar', () =>
      this.ui.partilhar(v.title, `/${handle}/v${v.n}`),
    );
  }
}
