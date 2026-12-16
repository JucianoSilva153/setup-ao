import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Store } from '../core/store';
import { Ui } from '../core/ui';
import { Icon } from './icon';
import { Sheet } from './ui-parts';

const MOTIVOS = [
  'Spam ou publicidade',
  'Expõe informação pessoal',
  'Ofensivo ou abusivo',
  'Preços ou peças falsos',
  'Outro motivo',
];

/** Folhas globais: entrar, guardar numa coleção e denunciar. */
@Component({
  selector: 'sa-folhas',
  imports: [FormsModule, RouterLink, Sheet, Icon],
  template: ` @if (ui.pedirSessao(); as motivo) {
      <sa-sheet titulo="Entra na setups.ao" (fechou)="ui.pedirSessao.set(null)">
        <p class="mudo">{{ motivo }}</p>
        <a
          class="sa-btn sa-btn--primary"
          routerLink="/entrar"
          [queryParams]="{ voltar: router.url }"
          (click)="ui.pedirSessao.set(null)"
          >Entrar</a
        >
        <a class="sa-btn" routerLink="/criar-conta" (click)="ui.pedirSessao.set(null)"
          >Criar conta</a
        >
      </sa-sheet>
    }
    @if (versao(); as v) {
      <sa-sheet titulo="Guardar numa coleção" (fechou)="ui.guardarVersao.set(null)">
        <p class="mudo">
          «{{ v.title }}», <span class="mono">v{{ v.n }}</span
          >. Guardas esta versão, mesmo que saia outra.
        </p>
        <div>
          @for (c of store.minhasColecoes(); track c.id) {
            <label class="marca linha-col">
              <input
                type="checkbox"
                [checked]="c.versionIds.includes(v.id)"
                (change)="store.alternarNaColecao(c.id, v.id)"
              />
              <span class="cresce">{{ c.name }}</span><span class="mono mudo pequeno">{{
                c.versionIds.length
              }}</span>
            </label>
          } @empty {
            <p class="mudo">Ainda não tens coleções. Cria a primeira.</p>
          }
        </div>
        <form class="linha" (ngSubmit)="criar(v.id)">
          <input
            class="campo cresce"
            name="nome"
            aria-label="Nome da nova coleção"
            placeholder="Nova coleção"
            maxlength="60"
            [(ngModel)]="nome"
          />
          <button class="sa-btn" [disabled]="!nome().trim()">
            <sa-icon name="publicar" [size]="16" />Criar
          </button>
        </form>
      </sa-sheet>
    }
    @if (ui.denuncia(); as d) {
      <sa-sheet titulo="Denunciar" (fechou)="fecharDenuncia()">
        <p class="mudo">{{ d.label }}. A equipa vê a denúncia; a pessoa não sabe quem a fez.</p>
        <fieldset>
          <legend class="sa-field__label">O que se passa?</legend>
          @for (m of motivos; track m) {
            <label class="marca linha-col"
              ><input
                type="radio"
                name="motivo"
                [value]="m"
                [checked]="motivo() === m"
                (change)="motivo.set(m)"
              />{{ m }}</label
            >
          }
        </fieldset>
        <div>
          <label class="sa-field__label" for="den-det">Detalhes (opcional)</label>
          <textarea
            id="den-det"
            class="campo"
            rows="3"
            maxlength="500"
            [(ngModel)]="detalhes"
          ></textarea>
        </div>
        <button
          type="button"
          class="sa-btn sa-btn--primary"
          [disabled]="!motivo()"
          (click)="enviar()"
        >
          Enviar denúncia
        </button>
      </sa-sheet>
    }`,
  styles: `
    .linha-col {
      min-height: var(--size-touch);
      border-bottom: 1px solid var(--line-soft);
    }
    fieldset {
      border: 0;
      margin: 0;
      padding: 0;
    }
    p {
      font-size: 14px;
    }
  `,
})
export class Folhas {
  protected readonly store = inject(Store);
  protected readonly ui = inject(Ui);
  protected readonly router = inject(Router);
  protected readonly motivos = MOTIVOS;
  protected readonly nome = signal('');
  protected readonly motivo = signal('');
  protected readonly detalhes = signal('');
  protected readonly versao = computed(() => this.store.version(this.ui.guardarVersao() ?? ''));

  protected criar(versionId: string): void {
    const nome = this.nome().trim();
    if (!nome) return;
    this.store.criarColecao(nome, versionId);
    this.nome.set('');
  }
  protected enviar(): void {
    const d = this.ui.denuncia()!;
    this.store.denunciar(
      d.target,
      d.targetId,
      d.label,
      d.link,
      this.motivo(),
      this.detalhes().trim(),
    );
    this.fecharDenuncia();
    this.ui.toast('Denúncia enviada. Obrigado por avisares');
  }
  protected fecharDenuncia(): void {
    this.ui.denuncia.set(null);
    this.motivo.set('');
    this.detalhes.set('');
  }
}
