import {
  Component,
  DestroyRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { diferencas } from '../../core/diff';
import { delta, haQuanto, kz, total, totalItem } from '../../core/format';
import { Store } from '../../core/store';
import { Ui } from '../../core/ui';
import { Icon } from '../../shared/icon';
import { PrecisaSessao } from '../../shared/precisa-sessao';
import { Sheet } from '../../shared/ui-parts';
import { Envios } from './envios';
import { RascunhoAtivo } from './rascunho-ativo';

/** Moldura dos 4 passos: cabeçalho, passos e, no desktop, o recibo da versão nova ao vivo. */
@Component({
  selector: 'sa-publicar',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Icon, PrecisaSessao, Sheet],
  templateUrl: 'publicar.html',
  // Sem encapsulamento para os estilos comuns chegarem aos passos (dentro do router-outlet)
  // sem os repetir em cada um. Todos os seletores começam por `sa-publicar`.
  styleUrls: ['./publicar.css', './passos-comum.css'],
  encapsulation: ViewEncapsulation.None,
})
export class Publicar {
  protected readonly store = inject(Store);
  protected readonly envios = inject(Envios);
  private readonly ui = inject(Ui);
  private readonly router = inject(Router);
  protected readonly kz = kz;
  protected readonly delta = delta;
  protected readonly total = total;
  protected readonly totalItem = totalItem;
  protected readonly passos = [
    { rota: 'fotos', nome: 'Fotos' },
    { rota: 'pecas', nome: 'Peças' },
    { rota: 'detalhes', nome: 'Detalhes' },
    { rota: 'rever', nome: 'Rever' },
  ];
  protected readonly d = inject(RascunhoAtivo).d;
  protected readonly aApagar = signal(false);
  protected readonly atual = computed(() =>
    this.store.me() ? this.store.atual(this.store.me()!.id) : undefined,
  );
  protected readonly dif = computed(() => {
    const d = this.d();
    const base = d?.baseVersionId ? this.store.version(d.baseVersionId) : undefined;
    return d && base ? diferencas(base, d) : null;
  });
  protected readonly novas = computed(() => new Set(this.dif()?.entrou.map((i) => i.id)));
  private readonly agora = signal(0);
  protected readonly guardado = computed(() => {
    const s = Math.round((this.agora() - Date.parse(this.d()!.savedAt)) / 1000);
    return s < 2 ? 'agora' : s < 60 ? `há ${s} s` : haQuanto(this.d()!.savedAt);
  });

  constructor() {
    const destruir = inject(DestroyRef);
    afterNextRender(() => {
      this.agora.set(Date.now());
      const t = setInterval(() => this.agora.set(Date.now()), 3000);
      destruir.onDestroy(() => clearInterval(t));
    });
  }
  protected comecar(derivar: boolean): void {
    this.store.iniciarRascunho(derivar);
    this.router.navigate(['/publicar/fotos']);
  }
  protected apagar(): void {
    this.aApagar.set(false);
    this.store.apagarRascunho();
    this.ui.toast('Rascunho apagado');
  }
  protected fechar(): void {
    if (this.d()) this.ui.toast('Rascunho guardado. Continuas quando quiseres');
    this.router.navigate(['/']);
  }
}
