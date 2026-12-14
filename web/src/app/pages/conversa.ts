import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { haQuanto, plural } from '../core/format';
import { Comment, SetupVersion, User } from '../core/models';
import { Store } from '../core/store';
import { Ui } from '../core/ui';
import { Icon } from '../shared/icon';
import { Avatar } from '../shared/ui-parts';

/** Parte o texto em pedaços para destacar @menções sem usar HTML. */
function partes(body: string): { t: string; m: boolean }[] {
  return body.split(/(@[a-z0-9._-]*[a-z0-9])/gi).filter(Boolean).map((t) => ({ t, m: t.startsWith('@') }));
}

@Component({
  selector: 'sa-conversa',
  imports: [FormsModule, RouterLink, Icon, Avatar],
  template: `
    <h2 class="subtitulo">Conversa nesta versão <span class="sa-caption">{{ store.nComentarios(v().id) }}</span></h2>

    <form class="escrever" (ngSubmit)="enviar()">
      <label class="so-leitor" for="novo-com">Escrever comentário</label>
      <textarea id="novo-com" name="texto" class="campo" rows="2" maxlength="1000" [placeholder]="meu() ? 'Conta algo sobre esta versão' : 'Pergunta algo a ' + primeiro()" [(ngModel)]="texto"></textarea>
      <div class="linha linha--quebra">
        <label class="sobre"><span class="mudo">Sobre</span>
          <select name="peca" [(ngModel)]="peca"><option value="">o setup todo</option>
            @for (i of v().items; track i.id; let n = $index) { <option [value]="i.id">{{ num(n) }} {{ i.short }}</option> }
          </select></label>
        <button class="sa-btn sa-btn--primary fim" [disabled]="!texto().trim()">Enviar</button>
      </div>
    </form>

    @for (c of store.topo(v().id); track c.id) {
      <article class="fio" [id]="'c-' + c.id">
        @if (c.deletedAt) { <p class="mudo">Comentário removido.</p> } @else {
          <div class="quem"><sa-avatar [user]="de(c)" [size]="28" /><a [routerLink]="['/perfil', de(c).handle]">&#64;{{ de(c).handle }}</a>
            @if (c.userId === v().userId) { <span class="selo">autor</span> }
            <span class="mudo pequeno">{{ ha(c.createdAt) }}@if (sobre(c); as s) { · sobre <span class="mono ref">{{ s }}</span> }</span>
            @if (c.userId !== store.me()?.id) { <button type="button" class="acao acao--icone" aria-label="Denunciar comentário" (click)="denunciar(c)"><sa-icon name="denunciar" [size]="14" /></button> }</div>
          <p class="corpo">@for (p of partes(c.body); track $index) {<span [class.mencao]="p.m">{{ p.t }}</span>}</p>
          <div class="acoes">
            <button type="button" class="acao" [attr.aria-pressed]="gostei(c)" (click)="store.gostarComentario(c)">Gosto @if (gostos(c)) { <span class="mono">{{ gostos(c) }}</span> }</button>
            <button type="button" class="acao" (click)="responder(c)">Responder</button>
            @if (c.userId !== store.me()?.id) {
              <button type="button" class="acao" [attr.aria-pressed]="quero(c)" (click)="store.queroSaber(c)">Também quero saber <span class="mono">{{ c.baseFollowers + c.followers.length }}</span></button>
            }
            @if (c.userId === store.me()?.id) { <button type="button" class="acao" (click)="apagar(c)">Apagar</button> }
          </div>
        }
        @for (r of store.respostas(c); track r.id) {
          <div class="sa-answer resposta" [class.sa-answer--helpful]="r.id === c.helpfulReplyId" [id]="'c-' + r.id">
            @if (r.deletedAt) { <p class="mudo">Resposta removida.</p> } @else {
              <div class="cresce">
                @if (r.id === c.helpfulReplyId) { <span class="sa-answer__badge"><sa-icon name="util" [size]="12" />Resposta útil</span> }
                <div class="quem"><sa-avatar [user]="de(r)" [size]="22" /><a [routerLink]="['/perfil', de(r).handle]">&#64;{{ de(r).handle }}</a>
                  @if (r.userId === v().userId) { <span class="selo">autor</span> }<span class="mudo pequeno">{{ ha(r.createdAt) }}</span>
                  @if (r.userId !== store.me()?.id) { <button type="button" class="acao acao--icone" aria-label="Denunciar resposta" (click)="denunciar(r)"><sa-icon name="denunciar" [size]="14" /></button> }</div>
                <p class="corpo corpo--resposta">@for (p of partes(r.body); track $index) {<span [class.mencao]="p.m">{{ p.t }}</span>}</p>
                <div class="acoes acoes--resposta">
                  <button type="button" class="acao" [attr.aria-pressed]="gostei(r)" (click)="store.gostarComentario(r)">Gosto @if (gostos(r)) { <span class="mono">{{ gostos(r) }}</span> }</button>
                  @if (c.userId === store.me()?.id && r.userId !== store.me()?.id) {
                    <button type="button" class="acao" [attr.aria-pressed]="r.id === c.helpfulReplyId" (click)="store.marcarUtil(c, r)">{{ r.id === c.helpfulReplyId ? 'Desmarcar como útil' : 'Marcar como útil' }}</button>
                  }
                  @if (r.userId === store.me()?.id) { <button type="button" class="acao" (click)="apagar(r)">Apagar</button> }
                </div>
              </div>
            }
          </div>
        }
        @if (aResponder() === c.id) {
          <form class="escrever resposta" (ngSubmit)="enviarResposta(c)">
            <label class="so-leitor" [for]="'r-' + c.id">Resposta a &#64;{{ de(c).handle }}</label>
            <textarea [id]="'r-' + c.id" name="resposta" class="campo" rows="2" maxlength="1000" [placeholder]="'Responder a @' + de(c).handle" [(ngModel)]="resposta"></textarea>
            <div class="linha"><button type="button" class="sa-btn sa-btn--ghost sa-btn--sm fim" (click)="aResponder.set(null)">Cancelar</button>
              <button class="sa-btn sa-btn--primary sa-btn--sm" [disabled]="!resposta().trim()">Responder</button></div>
          </form>
        }
      </article>
    } @empty {
      <div class="sa-empty"><h3>Ainda ninguém perguntou</h3><p>Pergunta pela loja, pelo preço ou por como aguenta as quebras de energia.</p></div>
    }`,
  styles: `
    :host { display: flex; flex-direction: column; gap: var(--space-3); scroll-margin-top: 72px; }
    .escrever { display: flex; flex-direction: column; gap: var(--space-2); }
    .sobre { display: flex; align-items: center; gap: var(--space-1-5); font-size: 12px; min-width: 0; }
    .sobre select { height: var(--size-touch); max-width: 200px; border: 0; background: transparent; color: var(--ink); font: 600 12px/16px var(--font-sans); cursor: pointer; }
    .sobre option { background: var(--surface); }
    .fio { border: 1px solid var(--line); border-radius: var(--radius-lg); background: var(--surface); padding: var(--space-3) var(--space-4); scroll-margin-top: 84px; }
    .fio:target { border-color: var(--ink); }
    .quem { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-1-5); }
    .quem a { font: 600 13px/18px var(--font-sans); }
    .ref { color: var(--ink); }
    .selo { padding: 1px 5px; border-radius: var(--radius-xs); background: var(--surface-chip); font: 500 10px/14px var(--font-mono); }
    .corpo { margin: var(--space-1-5) 0 0 34px; font-size: 14px; line-height: 21px; overflow-wrap: anywhere; white-space: pre-line; }
    .corpo--resposta { margin-left: 28px; }
    .mencao { font-weight: 600; }
    .acoes { display: flex; flex-wrap: wrap; gap: 0 var(--space-4); margin-left: 34px; }
    .acoes--resposta { margin-left: 28px; }
    .acao { min-height: 36px; display: inline-flex; align-items: center; gap: var(--space-1); border: 0; background: none; padding: 0; color: var(--ink-muted); font: 600 12px/16px var(--font-sans); cursor: pointer; }
    .acao:hover, .acao[aria-pressed='true'] { color: var(--ink); }
    .acao[aria-pressed='true'] { text-decoration: underline; text-underline-offset: 3px; }
    .acao--icone { min-width: 28px; justify-content: center; margin-left: auto; }
    .resposta { margin: var(--space-2) 0 0 var(--space-4); }
    .sa-answer { padding-bottom: 0; }
    .sa-answer > .mudo { padding-bottom: var(--space-3); }
    @media (min-width: 900px) { .resposta { margin-left: 34px; } }
  `,
})
export class Conversa {
  protected readonly store = inject(Store);
  private readonly ui = inject(Ui);
  readonly v = input.required<SetupVersion>();
  readonly autor = input.required<User>();
  protected readonly ha = haQuanto;
  protected readonly partes = partes;
  protected readonly plural = plural;
  protected readonly texto = signal('');
  protected readonly peca = signal('');
  protected readonly resposta = signal('');
  protected readonly aResponder = signal<string | null>(null);
  protected readonly meu = computed(() => this.v().userId === this.store.me()?.id);
  protected readonly primeiro = computed(() => this.autor().name.split(' ')[0]);

  protected num(i: number): string { return String(i + 1).padStart(2, '0'); }
  protected de(c: Comment): User { return this.store.user(c.userId); }
  protected gostos(c: Comment): number { return c.baseLikes + c.likes.length; }
  protected gostei(c: Comment): boolean { return c.likes.includes(this.store.me()?.id ?? ''); }
  protected quero(c: Comment): boolean { return c.followers.includes(this.store.me()?.id ?? ''); }
  protected sobre(c: Comment): string {
    const i = this.v().items.findIndex((x) => x.id === c.itemId);
    return i < 0 ? '' : `${this.num(i)} ${this.v().items[i].short}`;
  }
  protected enviar(): void {
    const t = this.texto().trim();
    if (!t || !this.store.exigeSessao('Entra para perguntar ou responder.')) return;
    this.store.comentar(this.v(), t, { itemId: this.peca() || undefined });
    this.texto.set('');
    this.peca.set('');
  }
  protected responder(c: Comment): void {
    if (!this.store.exigeSessao('Entra para responder.')) return;
    this.resposta.set('');
    this.aResponder.set(c.id);
    setTimeout(() => document.getElementById(`r-${c.id}`)?.focus());
  }
  protected enviarResposta(c: Comment): void {
    const t = this.resposta().trim();
    if (!t) return;
    this.store.comentar(this.v(), t, { parentId: c.id });
    this.aResponder.set(null);
  }
  protected apagar(c: Comment): void {
    this.store.apagarComentario(c);
    this.ui.toast('Comentário apagado');
  }
  protected denunciar(c: Comment): void {
    if (!this.store.exigeSessao('Entra para denunciar.')) return;
    const link = `/${this.autor().handle}/v${this.v().n}`;
    this.ui.denuncia.set({ target: 'comentário', targetId: c.id, label: `Comentário de @${this.de(c).handle}`, link });
  }
}
