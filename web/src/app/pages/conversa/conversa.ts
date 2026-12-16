import {
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { haQuanto, plural } from '../../core/format';
import { Comment, SetupVersion, User } from '../../core/models';
import { Store } from '../../core/store';
import { Ui } from '../../core/ui';
import { Icon } from '../../shared/icon';
import { Avatar } from '../../shared/ui-parts';

/** Parte o texto em pedaços para destacar @menções sem usar HTML. */
function partes(body: string): { t: string; m: boolean }[] {
  return body
    .split(/(@[a-z0-9._-]*[a-z0-9])/gi)
    .filter(Boolean)
    .map((t) => ({ t, m: t.startsWith('@') }));
}

@Component({
  selector: 'sa-conversa',
  imports: [FormsModule, RouterLink, Icon, Avatar],
  templateUrl: 'conversa.html',
  styleUrl: 'conversa.css',
})
export class Conversa {
  protected readonly store = inject(Store);
  private readonly ui = inject(Ui);
  private readonly injector = inject(Injector);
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

  protected num(i: number): string {
    return String(i + 1).padStart(2, '0');
  }
  protected de(c: Comment): User {
    return this.store.user(c.userId);
  }
  protected gostos(c: Comment): number {
    return c.baseLikes + c.likes.length;
  }
  protected gostei(c: Comment): boolean {
    return c.likes.includes(this.store.me()?.id ?? '');
  }
  protected quero(c: Comment): boolean {
    return c.followers.includes(this.store.me()?.id ?? '');
  }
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
    afterNextRender(() => document.getElementById(`r-${c.id}`)?.focus(), {
      injector: this.injector,
    });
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
    this.ui.denuncia.set({
      target: 'comentário',
      targetId: c.id,
      label: `Comentário de @${this.de(c).handle}`,
      link,
    });
  }
}
