import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { diferencas } from '../../../core/diff';
import { delta, kz, plural, total, totalItem } from '../../../core/format';
import { Draft, Item, NICHOS, SetupVersion } from '../../../core/models';
import { Store } from '../../../core/store';
import { Ui } from '../../../core/ui';
import { Icon } from '../../../shared/icon';
import { SetupCard } from '../../../shared/setup-card';
import { SetupPhoto } from '../../../shared/ui-parts';
import { Envios } from '../envios';

@Component({
  selector: 'sa-fotos',
  imports: [RouterLink, Icon, SetupPhoto],
  styleUrl: './passos.css',
  templateUrl: 'passos.html',
})
export class Fotos {
  protected readonly store = inject(Store);
  protected readonly envios = inject(Envios);
  private readonly ui = inject(Ui);
  protected readonly d = computed(() => this.store.rascunho()!);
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

@Component({
  selector: 'sa-pecas',
  imports: [RouterLink, Icon],
  styleUrl: './passos.css',
  template: ` <div>
      <h1>Peças</h1>
      <p class="mudo">Junta o que entrou e tira o que saiu.</p>
    </div>
    @if (dif(); as x) {
      <div class="painel derivado">
        <span
          >Derivado da v{{ d().baseN }} · {{ plural(x.base.items.length, 'peça', 'peças') }}</span
        ><span class="mono">{{ kz(total(x.base.items)) }} → {{ kz(total(d().items)) }}</span
        ><span class="mono fim">−{{ x.saiu.length }} · +{{ x.entrou.length }}</span>
      </div>
    }
    <ul class="lista">
      @for (i of d().items; track i.id) {
        <li>
          <span class="cresce"
            >{{ store.nome(i) }}
            @if (nova(i)) {
              <span class="sa-version sa-version--new">nova</span>
            }
            <small class="mudo"
              >{{ i.category }} · {{ i.acquisition.origin
              }}{{ i.pin ? ' · marcada na foto' : '' }}</small
            ></span
          ><span class="mono pequeno">{{ kz(totalItem(i)) }}</span>
          <a
            class="sa-icon-btn sa-icon-btn--ghost"
            [routerLink]="['/publicar/pecas', i.id]"
            [attr.aria-label]="'Editar ' + store.nome(i)"
            ><sa-icon name="editar" [size]="16"
          /></a>
          <button
            type="button"
            class="sa-icon-btn sa-icon-btn--ghost"
            [attr.aria-label]="'Tirar ' + store.nome(i)"
            (click)="tirar(i)"
          >
            <sa-icon name="apagar" [size]="16" />
          </button>
        </li>
      } @empty {
        <li class="sa-empty">
          <h3>Ainda não há peças</h3>
          <p>Começa pela peça principal: o computador ou o monitor.</p>
        </li>
      }
    </ul>
    @if (dif()?.saiu?.length) {
      <section>
        <h2 class="subtitulo">Saíram nesta versão</h2>
        <ul class="lista">
          @for (i of dif()!.saiu; track i.id) {
            <li class="mudo">
              <s class="cresce">{{ store.nome(i) }}</s><button
                type="button"
                class="sa-btn sa-btn--sm"
                (click)="store.guardarPeca(i)"
              >
                Repor
              </button>
            </li>
          }
        </ul>
      </section>
    }
    <div class="rodape">
      <a class="sa-btn" routerLink="/publicar/pecas/nova"
        ><sa-icon name="publicar" [size]="16" />Adicionar peça</a
      ><a class="sa-btn sa-btn--primary" routerLink="/publicar/detalhes">Continuar</a>
    </div>`,
})
export class Pecas {
  protected readonly store = inject(Store);
  private readonly ui = inject(Ui);
  protected readonly kz = kz;
  protected readonly total = total;
  protected readonly totalItem = totalItem;
  protected readonly plural = plural;
  protected readonly d = computed(() => this.store.rascunho()!);
  protected readonly dif = computed(() => {
    const base = this.store.version(this.d().baseVersionId ?? '');
    return base ? { base, ...diferencas(base, this.d()) } : null;
  });
  protected nova(i: Item): boolean {
    return !!this.dif()?.entrou.some((x) => x.id === i.id);
  }
  protected tirar(i: Item): void {
    const items = this.d().items;
    this.store.mudarRascunho({ items: items.filter((x) => x.id !== i.id) });
    this.ui.toast(`Tiraste «${this.store.nome(i)}»`, 'Repor', () =>
      this.store.mudarRascunho({ items }),
    );
  }
}

@Component({
  selector: 'sa-detalhes',
  imports: [FormsModule, RouterLink],
  styleUrl: './passos.css',
  template: ` <h1>Detalhes</h1>
    <div>
      <label class="rotulo" for="t">Título</label
      ><input
        id="t"
        class="campo"
        maxlength="80"
        placeholder="Ex.: Home office que aguenta a quebra de luz"
        [ngModel]="d().title"
        (ngModelChange)="por({ title: $event })"
      />
    </div>
    @if (d().n > 1) {
      <div>
        <label class="rotulo" for="c">O que mudou nesta versão</label
        ><input
          id="c"
          class="campo"
          maxlength="60"
          placeholder="Ex.: Monitor maior, cadeira nova"
          [ngModel]="d().change"
          (ngModelChange)="por({ change: $event })"
        />
      </div>
    }
    <div>
      <label class="rotulo" for="ds">Descrição (opcional)</label
      ><textarea
        id="ds"
        class="campo"
        rows="4"
        maxlength="600"
        placeholder="Para que usas o setup e o que aprendeste ao montá-lo"
        [ngModel]="d().description"
        (ngModelChange)="por({ description: $event })"
      ></textarea>
    </div>
    <fieldset>
      <legend class="rotulo">Nicho</legend>
      <div class="chips">
        @for (n of nichos; track n) {
          <button
            type="button"
            class="sa-chip"
            [attr.aria-pressed]="d().nicho === n"
            (click)="por({ nicho: n })"
          >
            {{ n }}
          </button>
        }
      </div>
    </fieldset>
    <div>
      <label class="rotulo" for="l">Cidade (opcional)</label
      ><input
        id="l"
        class="campo"
        maxlength="40"
        placeholder="Ex.: Luanda"
        [ngModel]="d().location"
        (ngModelChange)="por({ location: $event })"
      />
      <p class="mudo pequeno">Fica pública. Nunca ponhas a morada.</p>
    </div>
    <div>
      <label class="rotulo" for="g">Etiquetas (opcional)</label
      ><input
        id="g"
        class="campo"
        placeholder="Separa com vírgulas: minimalista, dois monitores"
        [value]="d().tags.join(', ')"
        (change)="etiquetas($event)"
      />
    </div>
    <div class="rodape">
      <a class="sa-btn sa-btn--primary" routerLink="/publicar/rever">Continuar para rever</a>
    </div>`,
})
export class Detalhes {
  private readonly store = inject(Store);
  protected readonly nichos = NICHOS;
  protected readonly d = computed(() => this.store.rascunho()!);
  protected por(x: Partial<Draft>): void {
    this.store.mudarRascunho(x);
  }
  protected etiquetas(e: Event): void {
    const l = (e.target as HTMLInputElement).value
      .split(',')
      .map((t) => t.trim().toLowerCase().slice(0, 24))
      .filter(Boolean);
    this.por({ tags: [...new Set(l)].slice(0, 6) });
  }
}

@Component({
  selector: 'sa-rever',
  imports: [RouterLink, Icon],
  styleUrl: './passos.css',
  template: ` <div>
      <h1>Rever</h1>
      <p class="mudo">
        Depois de publicada, a v{{ d().n }} fica no histórico. Para mudar algo, publicas outra
        versão.
      </p>
    </div>
    @if (falta().length) {
      <div class="sa-alert sa-alert--warning">
        <div>
          <b>Falta pouco para publicar</b>
          <ul>
            @for (f of falta(); track f.texto) {
              <li>
                <a class="elo" [routerLink]="['/publicar', f.rota]">{{ f.texto }}</a>
              </li>
            }
          </ul>
        </div>
      </div>
    }
    <div class="painel">
      <div class="conta">
        <span>Título</span><b>{{ d().title || '—' }}</b>
      </div>
      @if (d().n > 1) {
        <div class="conta">
          <span>O que mudou</span><span>{{ d().change || '—' }}</span>
        </div>
      }
      <div class="conta">
        <span>Nicho e cidade</span
        ><span>{{ d().nicho }}{{ d().location ? ', ' + d().location : '' }}</span>
      </div>
      <div class="conta">
        <span>Fotos</span><span class="mono">{{ d().photos.length }}</span>
      </div>
      <div class="conta">
        <span>Peças</span
        ><span class="mono"
          >{{ d().items.length }}
          @if (dif(); as x) {
            (−{{ x.saiu.length }} · +{{ x.entrou.length }})
          }
        </span>
      </div>
      <div class="conta soma">
        <span>Total</span><span class="mono">{{ kz(total(d().items)) }}</span>
      </div>
      @if (dif(); as x) {
        <div class="conta">
          <span class="mudo">vs v{{ d().baseN }}</span
          ><span class="mono">{{ delta(x.custo) }}</span>
        </div>
      }
    </div>
    <div class="sa-alert sa-alert--info">
      <sa-icon name="escudo" [size]="16" /><span
        >Toda a gente vai ver as fotos, as peças, os preços, as lojas e a cidade. A localização das
        fotos é removida. Vê se não aparece a tua morada.</span
      >
    </div>
    <div class="rodape">
      <a class="sa-btn" routerLink="/publicar/previa">Pré-visualizar</a
      ><button
        type="button"
        class="sa-btn sa-btn--primary"
        [disabled]="!!falta().length || !!envios.aEnviar().length"
        (click)="publicar()"
      >
        {{ envios.aEnviar().length ? 'À espera das fotos' : 'Publicar v' + d().n }}
      </button>
    </div>`,
})
export class Rever {
  private readonly store = inject(Store);
  protected readonly envios = inject(Envios);
  private readonly router = inject(Router);
  private readonly ui = inject(Ui);
  protected readonly kz = kz;
  protected readonly delta = delta;
  protected readonly total = total;
  protected readonly d = computed(() => this.store.rascunho()!);
  protected readonly dif = computed(() => {
    const base = this.store.version(this.d().baseVersionId ?? '');
    return base ? diferencas(base, this.d()) : null;
  });
  protected readonly falta = computed(() => {
    const d = this.d();
    return [
      { ok: d.photos.length, texto: 'Junta pelo menos uma foto', rota: 'fotos' },
      { ok: d.items.length, texto: 'Junta pelo menos uma peça', rota: 'pecas' },
      { ok: d.title.trim(), texto: 'Escreve o título', rota: 'detalhes' },
      { ok: d.n === 1 || d.change.trim(), texto: 'Diz o que mudou nesta versão', rota: 'detalhes' },
    ].filter((x) => !x.ok);
  });
  protected async publicar(): Promise<void> {
    if (this.falta().length) return;
    const handle = this.store.me()!.handle;
    // Sai primeiro desta tela: ela precisa do rascunho, que deixa de existir ao publicar.
    const v = this.store.publicar();
    if (!v) return;
    await this.router.navigate(['/', handle]);
    this.ui.toast(`v${v.n} publicada`, 'Partilhar', () =>
      this.ui.partilhar(v.title, `/${handle}/v${v.n}`),
    );
  }
}

@Component({
  selector: 'sa-previa',
  imports: [RouterLink, SetupCard],
  styleUrl: './passos.css',
  template: ` <div>
      <h1>Pré-visualização</h1>
      <p class="mudo">É assim que a v{{ d().n }} aparece no início.</p>
    </div>
    <div class="previa" inert><sa-setup-card [v]="v()" /></div>
    <div class="rodape">
      <a class="sa-btn sa-btn--primary" routerLink="/publicar/rever">Voltar a rever</a>
    </div>`,
})
export class Previa {
  private readonly store = inject(Store);
  protected readonly d = computed(() => this.store.rascunho()!);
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
