import {
  Component,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Photo, User } from '../core/models';
import { Store } from '../core/store';
import { Icon } from './icon';

/** Avatar com iniciais. */
@Component({
  selector: 'sa-avatar',
  template: `<span
    class="sa-avatar"
    [style.width.px]="size()"
    [style.height.px]="size()"
    [style.fontSize.px]="size() * 0.38"
    [style.background]="'var(--avatar-' + user().avatar + ')'"
    [class.novo]="ring()"
    aria-hidden="true"
    >{{ iniciais() }}</span
  >`,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }
    .novo {
      box-shadow:
        0 0 0 2px var(--surface),
        0 0 0 3.5px var(--ink);
    }
  `,
})
export class Avatar {
  readonly user = input.required<User>();
  readonly size = input(32);
  readonly ring = input(false);
  protected readonly iniciais = computed(() =>
    this.user()
      .name.split(' ')
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase(),
  );
}

/**
 * Foto do setup. Sem `src`, desenha uma cena ilustrada (só para os dados de exemplo).
 * As cores da ilustração são conteúdo, não interface, por isso não usam tokens.
 */
@Component({
  selector: 'sa-photo',
  template: ` @if (photo()?.src; as src) {
      <img [src]="src" [alt]="alt()" loading="lazy" decoding="async" />
    } @else {
      <svg
        viewBox="0 0 320 200"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        [attr.aria-label]="alt()"
      >
        <rect width="320" height="200" [attr.fill]="cor().parede" />
        @switch (cena()) {
          @case (0) {
            <rect y="158" width="320" height="42" [attr.fill]="cor().mesa" />
            <rect x="92" y="44" width="136" height="88" rx="4" fill="#2A2A28" />
            <rect x="97" y="49" width="126" height="78" rx="2" [attr.fill]="cor().ecra" />
            <path
              d="M106 60h46M106 70h70M114 80h52M114 90h36M106 100h60"
              stroke="#fff"
              stroke-opacity=".5"
              stroke-width="3"
            />
            <path d="M154 132h12v22h18v5h-48v-5h18z" fill="#2A2A28" />
            <rect x="24" y="90" width="38" height="70" rx="4" fill="#3A3A37" />
            <circle cx="43" cy="108" r="9" fill="#555550" />
            <circle cx="43" cy="132" r="9" fill="#555550" />
            <rect x="252" y="126" width="34" height="33" rx="4" fill="#3A3A37" />
            <circle cx="269" cy="138" r="3" fill="#A9C47F" />
            <rect x="116" y="166" width="74" height="12" rx="3" fill="#3A3A37" />
            <rect x="200" y="165" width="12" height="15" rx="6" fill="#3A3A37" />
          }
          @case (1) {
            <rect y="158" width="320" height="42" [attr.fill]="cor().mesa" />
            <rect x="72" y="52" width="120" height="78" rx="4" fill="#2A2A28" />
            <rect x="77" y="57" width="110" height="68" rx="2" [attr.fill]="cor().ecra" />
            <path d="M77 112l28-26 20 16 26-30 36 36v17H77z" fill="#fff" fill-opacity=".22" />
            <rect x="202" y="30" width="54" height="100" rx="4" fill="#2A2A28" />
            <rect x="206" y="35" width="46" height="90" rx="2" [attr.fill]="cor().ecra" />
            <path
              d="M212 48h32M212 58h24M212 68h30M212 78h20"
              stroke="#fff"
              stroke-opacity=".5"
              stroke-width="3"
            />
            <path d="M126 130h12v28h-12zM223 130h12v28h-12z" fill="#2A2A28" />
            <rect x="20" y="86" width="40" height="74" rx="4" fill="#3A3A37" />
            <circle cx="40" cy="106" r="10" fill="#7A6BB0" />
            <circle cx="40" cy="134" r="10" fill="#7A6BB0" />
            <rect x="264" y="122" width="36" height="37" rx="4" fill="#3A3A37" />
            <rect x="92" y="166" width="82" height="13" rx="3" fill="#3A3A37" />
            <rect x="184" y="166" width="12" height="15" rx="6" fill="#3A3A37" />
          }
          @case (2) {
            <rect x="242" y="18" width="58" height="76" fill="#fff" fill-opacity=".6" />
            <path d="M271 18v76M242 56h58" [attr.stroke]="cor().parede" stroke-width="4" />
            <rect y="156" width="320" height="10" [attr.fill]="cor().mesa" />
            <path d="M40 166h8v34h-8zM272 166h8v34h-8z" fill="#2A2A28" />
            <rect x="118" y="36" width="122" height="78" rx="4" fill="#2A2A28" />
            <rect x="122" y="40" width="114" height="70" rx="2" [attr.fill]="cor().ecra" />
            <circle cx="160" cy="76" r="18" fill="#fff" fill-opacity=".35" />
            <rect x="182" y="62" width="36" height="28" rx="4" fill="#fff" fill-opacity=".25" />
            <path d="M173 114h12v42h-12z" fill="#2A2A28" />
            <rect x="30" y="102" width="74" height="48" rx="3" fill="#8E8E87" />
            <rect x="34" y="106" width="66" height="40" [attr.fill]="cor().ecra" />
            <rect x="24" y="150" width="86" height="6" rx="3" fill="#B5B5AE" />
            <path d="M202 148h56l6 8h-68z" fill="#3A3A37" />
          }
          @case (3) {
            <rect y="152" width="320" height="48" [attr.fill]="cor().mesa" />
            <rect x="112" y="78" width="108" height="66" rx="4" fill="#2A2A28" />
            <rect x="117" y="83" width="98" height="56" [attr.fill]="cor().ecra" />
            <path
              d="M126 94h52M126 104h72M126 114h60"
              stroke="#fff"
              stroke-opacity=".5"
              stroke-width="3"
            />
            <path d="M100 144h132l8 10H92z" fill="#4A4A46" />
            <path d="M262 154V92l-28-24" stroke="#2A2A28" stroke-width="5" fill="none" />
            <path d="M214 66l26-16 10 18z" fill="#2A2A28" />
            <path d="M212 72l34 6-46 60h-28z" fill="#fff" fill-opacity=".3" />
            <rect x="248" y="150" width="28" height="6" rx="3" fill="#2A2A28" />
            <path d="M34 120h40v8H34zM30 128h48v10H30zM36 138h40v14H36z" fill="#73563F" />
          }
          @case (4) {
            <rect y="156" width="320" height="44" [attr.fill]="cor().mesa" />
            <rect x="96" y="48" width="130" height="82" rx="4" fill="#2A2A28" />
            <rect x="101" y="53" width="120" height="72" rx="2" [attr.fill]="cor().ecra" />
            <path d="M155 130h12v22h16v5h-44v-5h16z" fill="#2A2A28" />
            <rect x="232" y="138" width="46" height="18" rx="5" fill="#B5B5AE" />
            <rect x="122" y="166" width="72" height="11" rx="3" fill="#DCDCD6" />
            <path
              d="M58 156c-14-26-8-44 0-54 8 10 14 28 0 54zM58 156c-22-8-28-22-28-34 14 4 26 14 28 34z"
              fill="#5B6B4E"
            />
            <path d="M46 144h24l-4 18H50z" fill="#C9C0AE" />
          }
          @case (5) {
            <rect y="158" width="320" height="42" [attr.fill]="cor().mesa" />
            <path d="M0 0h320v26H0z" fill="#2A2A28" fill-opacity=".12" />
            <rect x="34" y="66" width="48" height="90" rx="4" fill="#2A2A28" />
            <circle cx="58" cy="88" r="9" fill="#73563F" />
            <circle cx="58" cy="124" r="17" fill="#C9A227" />
            <rect x="246" y="66" width="48" height="90" rx="4" fill="#2A2A28" />
            <circle cx="270" cy="88" r="9" fill="#73563F" />
            <circle cx="270" cy="124" r="17" fill="#C9A227" />
            <rect x="98" y="46" width="132" height="80" rx="4" fill="#2A2A28" />
            <rect x="103" y="51" width="122" height="70" rx="2" [attr.fill]="cor().ecra" />
            <path
              d="M110 86v-8M118 86V66M126 86V60M134 86V72M142 86V56M150 86V64M158 86V74M166 86V62M174 86V70M182 86V58M190 86V76M198 86V66M206 86v-8"
              stroke="#fff"
              stroke-opacity=".6"
              stroke-width="4"
            />
            <path d="M158 126h12v30h-12z" fill="#2A2A28" />
            <rect x="122" y="140" width="46" height="18" rx="3" fill="#B42318" />
            <circle cx="134" cy="149" r="4" fill="#fff" />
            <circle cx="150" cy="149" r="4" fill="#fff" />
          }
          @case (6) {
            <rect y="120" width="320" height="80" [attr.fill]="cor().mesa" />
            <rect x="46" y="92" width="196" height="62" rx="8" fill="#2A2A28" />
            <path
              d="M58 106h172M58 120h172M58 134h172"
              stroke="#77776F"
              stroke-width="9"
              stroke-dasharray="9 4"
            />
            <rect x="262" y="100" width="30" height="50" rx="15" fill="#2A2A28" />
          }
          @case (7) {
            <rect y="140" width="320" height="60" [attr.fill]="cor().mesa" />
            <path d="M104 40q56-16 112 0l-8 66H112z" fill="#3A3A37" />
            <rect x="96" y="106" width="128" height="18" rx="9" fill="#2A2A28" />
            <path
              d="M156 124h8v34h-8zM112 172l48-16 48 16"
              stroke="#2A2A28"
              stroke-width="6"
              fill="none"
            />
            <circle cx="112" cy="176" r="6" fill="#2A2A28" />
            <circle cx="208" cy="176" r="6" fill="#2A2A28" />
          }
          @case (8) {
            <rect y="150" width="320" height="50" [attr.fill]="cor().mesa" />
            <rect x="60" y="60" width="96" height="92" rx="8" fill="#2A2A28" />
            <circle cx="84" cy="84" r="6" fill="#A9C47F" />
            <path d="M76 108h64M76 120h64M76 132h40" stroke="#55554F" stroke-width="5" />
            <path
              d="M156 132c40 0 30 40 70 40s30-60 70-60"
              stroke="#2A2A28"
              stroke-width="5"
              fill="none"
            />
            <rect x="196" y="96" width="62" height="30" rx="5" fill="#DCDCD6" />
            <circle cx="214" cy="111" r="6" fill="#77776F" />
            <circle cx="240" cy="111" r="6" fill="#77776F" />
          }
          @default {
            <rect x="30" y="30" width="260" height="140" rx="6" fill="#3A3A37" />
            <rect x="42" y="42" width="236" height="116" rx="3" [attr.fill]="cor().ecra" />
            <path
              d="M58 62h80M58 76h130M70 90h96M70 104h120M58 118h60M58 132h100"
              stroke="#fff"
              stroke-opacity=".5"
              stroke-width="5"
            />
          }
        }
      </svg>
    }`,
  styles: `
    :host {
      display: block;
      position: relative;
      overflow: hidden;
      background: var(--surface-chip);
    }
    svg,
    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
    }
  `,
})
export class SetupPhoto {
  readonly photo = input<Photo>();
  readonly alt = input('Foto do setup');
  /** Varia as cores entre setups com a mesma cena. */
  readonly tom = input('');
  protected readonly cena = computed(() => this.photo()?.scene ?? 4);
  protected readonly cor = computed(() => {
    const t = [...this.tom()].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETAS.length;
    return PALETAS[t];
  });
}
const PALETAS = [
  { parede: '#ECEBE6', mesa: '#CFC8BA', ecra: '#3F5A73' },
  { parede: '#E7EAE4', mesa: '#BDB59F', ecra: '#5B6B4E' },
  { parede: '#E4E7EA', mesa: '#B9BEC4', ecra: '#4B3F73' },
  { parede: '#EAE5DD', mesa: '#C4AD8F', ecra: '#73563F' },
  { parede: '#E2E6DF', mesa: '#B7BFB0', ecra: '#3F7366' },
  { parede: '#E9E4E8', mesa: '#C2B6BF', ecra: '#733F4F' },
];

/** Folha: em baixo no telemóvel, ao centro no desktop. Usa <dialog>, que trata do foco e do Esc. */
@Component({
  selector: 'sa-sheet',
  imports: [Icon],
  template: ` <dialog
    #d
    [attr.aria-label]="titulo()"
    (close)="fechou.emit()"
    (click)="fora($event)"
  >
    <div class="corpo">
      <header>
        <h2>{{ titulo() }}</h2>
        <button
          type="button"
          class="sa-icon-btn sa-icon-btn--ghost"
          aria-label="Fechar"
          (click)="d.close()"
        >
          <sa-icon name="fechar" />
        </button>
      </header>
      <ng-content />
    </div>
  </dialog>`,
  styles: `
    dialog {
      border: 0;
      padding: 0;
      margin: auto auto 0;
      width: 100%;
      max-width: 100%;
      max-height: 88dvh;
      overflow: auto;
      background: var(--surface);
      color: var(--ink);
      border-radius: var(--radius-xl) var(--radius-xl) 0 0;
      box-shadow: var(--shadow-overlay);
    }
    dialog::backdrop {
      background: var(--scrim);
    }
    dialog[open] {
      animation: subir var(--duration-base) ease-out;
    }
    @keyframes subir {
      from {
        transform: translateY(24px);
        opacity: 0;
      }
    }
    .corpo {
      padding: var(--space-4) var(--space-4) calc(var(--space-6) + env(safe-area-inset-bottom));
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
    }
    h2 {
      margin: 0;
      font: 600 16px/22px var(--font-sans);
    }
    @media (min-width: 720px) {
      dialog {
        margin: auto;
        max-width: 460px;
        border-radius: var(--radius-xl);
      }
      .corpo {
        padding: var(--space-5);
      }
    }
  `,
})
export class Sheet {
  readonly titulo = input.required<string>();
  readonly fechou = output<void>();
  private readonly d = viewChild.required<ElementRef<HTMLDialogElement>>('d');
  constructor() {
    afterNextRender(() => this.d().nativeElement.showModal());
  }
  protected fora(e: Event): void {
    if (e.target === this.d().nativeElement) this.d().nativeElement.close();
  }
}

@Component({
  selector: 'sa-follow',
  template: ` @if (user().id !== store.me()?.id) {
    <button
      type="button"
      class="sa-btn sa-btn--follow"
      [class.sa-btn--sm]="sm()"
      [class.sa-btn--primary]="!on()"
      [attr.aria-pressed]="on()"
      [attr.aria-label]="(on() ? 'A seguir @' : 'Seguir @') + user().handle"
      (click)="store.alternarSeguir(user())"
    >
      {{ on() ? 'A seguir' : 'Seguir' }}
    </button>
  }`,
})
export class FollowButton {
  protected readonly store = inject(Store);
  readonly user = input.required<User>();
  readonly sm = input(true);
  protected readonly on = computed(() => this.store.sigo(this.user().id));
}

@Component({
  selector: 'sa-logo',
  imports: [RouterLink],
  template: `<a class="sa-logo" routerLink="/" aria-label="setups.ao, início"
    >setups<span class="sa-logo__ao"><span class="sa-logo__dot">.</span>ao</span></a
  >`,
})
export class Logo {}

/** True só no browser; para trabalho que não pode correr no servidor. */
export const noBrowser = () => isPlatformBrowser(inject(PLATFORM_ID));
