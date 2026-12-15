import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { haQuanto, kz, plural, total, totalItem } from '../core/format';
import { Categoria, SetupVersion, grupoOrigem } from '../core/models';
import { Store } from '../core/store';
import { Icon } from './icon';
import { Avatar, FollowButton, SetupPhoto } from './ui-parts';

/** Até 4 fatias por categoria, da mais cara para a mais barata; a partir da 4.ª junta em "Resto". */
export function fatiasCusto(v: Pick<SetupVersion, 'items'>): { nome: string; valor: number }[] {
  const soma = new Map<Categoria, number>();
  for (const i of v.items) soma.set(i.category, (soma.get(i.category) ?? 0) + totalItem(i));
  const l = [...soma]
    .map(([nome, valor]) => ({ nome: nome as string, valor }))
    .filter((x) => x.valor > 0)
    .sort((a, b) => b.valor - a.valor);
  return l.length <= 4
    ? l
    : [...l.slice(0, 3), { nome: 'Resto', valor: l.slice(3).reduce((s, x) => s + x.valor, 0) }];
}

@Component({
  selector: 'sa-cost-bar',
  template: ` <div class="sa-costbar" aria-hidden="true">
      @for (f of fatias(); track f.nome) {
        <span [style.flex]="f.valor"></span>
      }
    </div>
    @if (legenda()) {
      <div class="sa-costlegend">
        @for (f of fatias(); track f.nome; let i = $index) {
          <span><i [style.background]="'var(--data-' + (i + 1) + ')'"></i>{{ f.nome }}</span>
        }
      </div>
    }`,
  styles: `
    :host {
      display: block;
    }
  `,
})
export class CostBar {
  readonly version = input.required<Pick<SetupVersion, 'items'>>();
  readonly legenda = input(true);
  protected readonly fatias = computed(() => fatiasCusto(this.version()));
}

/** Gosto, Inspirador, comentários e guardar, sempre sobre a versão mostrada. */
@Component({
  selector: 'sa-reactions',
  imports: [RouterLink, Icon],
  template: ` <div class="sa-reactions">
    <button
      type="button"
      class="sa-react"
      aria-label="Gosto"
      [attr.aria-pressed]="store.reagiu(v().id, 'gosto')"
      (click)="store.reagir(v(), 'gosto')"
    >
      <sa-icon name="gosto" [size]="16" />{{ store.contagem(v(), 'gosto') }}
    </button>
    <button
      type="button"
      class="sa-react"
      aria-label="Inspirador"
      [attr.aria-pressed]="store.reagiu(v().id, 'inspirador')"
      (click)="store.reagir(v(), 'inspirador')"
    >
      <sa-icon name="inspirador" [size]="16" />{{ store.contagem(v(), 'inspirador') }}
    </button>
    <a
      class="sa-react"
      aria-label="Comentários"
      [routerLink]="['/', store.user(v().userId).handle, 'v' + v().n]"
      fragment="conversa"
      ><sa-icon name="comentar" [size]="16" />{{ store.nComentarios(v().id) }}</a
    >
    <button
      type="button"
      class="sa-react"
      aria-label="Guardar"
      [attr.aria-pressed]="store.guardei(v().id)"
      (click)="store.alternarGuardar(v())"
    >
      <sa-icon name="guardar" [size]="16" />
    </button>
  </div>`,
})
export class Reactions {
  protected readonly store = inject(Store);
  readonly v = input.required<SetupVersion>();
}

@Component({
  selector: 'sa-setup-card',
  imports: [RouterLink, Avatar, SetupPhoto, FollowButton, CostBar, Reactions],
  template: ` <article class="sa-card">
    <div class="sa-card__head">
      <a [routerLink]="['/perfil', user().handle]" [attr.aria-label]="'Perfil de @' + user().handle"
        ><sa-avatar [user]="user()" [ring]="nova()"
      /></a>
      <div class="sa-card__who">
        <div class="sa-card__user">
          <a [routerLink]="['/perfil', user().handle]">&#64;{{ user().handle }}</a>
          <span class="sa-version" [class.sa-version--new]="nova()"
            >v{{ v().n }}{{ nova() ? ' nova' : '' }}</span
          >
        </div>
        <div class="sa-card__where">{{ cidade() }}{{ quando() }}</div>
      </div>
      <sa-follow [user]="user()" />
    </div>
    <a class="sa-card__media" [routerLink]="link()" tabindex="-1" aria-hidden="true">
      <sa-photo class="foto" [photo]="v().photos[0]" [tom]="v().userId" alt="" />
      @if (marcadas()) {
        <span class="sa-card__pins">{{ marcadas() }}</span>
      }
    </a>
    <div class="sa-card__body">
      <h3 class="sa-card__title">
        <a [routerLink]="link()">{{ v().title }}</a>
      </h3>
      <div class="sa-card__line">
        <span class="sa-price">{{ preco() }}</span><span class="sa-caption">{{ meta() }}</span>
      </div>
      <sa-cost-bar [version]="v()" />
      <div class="sa-card__tags">
        @for (t of principais(); track $index) {
          <span class="sa-tag">{{ t }}</span>
        }
      </div>
      @if (social(); as s) {
        <div class="sa-social">
          <span class="sa-stack">
            @for (u of s.users.slice(0, 3); track u.id) {
              <sa-avatar class="mini" [user]="u" [size]="20" />
            }
          </span>
          <span
            ><b>&#64;{{ s.users[0].handle }}</b
            >{{ s.total > 1 ? ' e mais ' + (s.total - 1) + ' reagiram' : ' reagiu' }}</span
          >
        </div>
      }
      @if (destaque(); as c) {
        <a class="sa-quote" [routerLink]="link()" fragment="conversa"
          ><sa-avatar [user]="store.user(c.userId)" [size]="22" />
          <span
            ><b>&#64;{{ store.user(c.userId).handle }}</b> {{ c.body }}</span
          ></a
        >
      }
    </div>
    <sa-reactions [v]="v()" />
  </article>`,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .sa-card__media {
      display: block;
      height: auto;
      aspect-ratio: 16 / 10;
    }
    .foto {
      height: 100%;
    }
    .sa-card__head > a {
      display: inline-flex;
      border-radius: var(--radius-full);
    }
    .mini + .mini {
      margin-left: -8px;
    }
    .sa-quote > span {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
    }
    .sa-quote b {
      font-weight: 600;
    }
    .sa-card__user .sa-version {
      margin-left: 2px;
    }
  `,
})
export class SetupCard {
  protected readonly store = inject(Store);
  readonly v = input.required<SetupVersion>();
  protected readonly user = computed(() => this.store.user(this.v().userId));
  protected readonly link = computed(() => [
    '/',
    this.user().handle,
    ...(this.store.atual(this.v().userId)?.id === this.v().id ? [] : [`v${this.v().n}`]),
  ]);
  protected readonly nova = computed(() =>
    this.store.novidades().some((n) => n.nova && n.version.id === this.v().id),
  );
  protected readonly cidade = computed(() => (this.v().location ? `${this.v().location} · ` : ''));
  protected readonly quando = computed(() => haQuanto(this.v().createdAt));
  protected readonly preco = computed(() => kz(total(this.v().items)));
  protected readonly marcadas = computed(() => {
    const n = this.v().items.filter((i) => i.pin).length;
    return n ? plural(n, 'peça marcada', 'peças marcadas') : '';
  });
  protected readonly meta = computed(() => {
    const imp = this.v().items.filter(
      (i) => grupoOrigem(i.acquisition.origin) === 'Importadas',
    ).length;
    return (
      plural(this.v().items.length, 'peça', 'peças') +
      (imp ? ` · ${plural(imp, 'importada', 'importadas')}` : '')
    );
  });
  protected readonly principais = computed(() =>
    [...this.v().items]
      .sort((a, b) => totalItem(b) - totalItem(a))
      .slice(0, 3)
      .map((i) => this.store.nome(i)),
  );
  protected readonly social = computed(() => {
    const s = this.store.provaSocial(this.v());
    return s.users.length ? s : null;
  });
  protected readonly destaque = computed(() => this.store.comentarioDestaque(this.v().id));
}
