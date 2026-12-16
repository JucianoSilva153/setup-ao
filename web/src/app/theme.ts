import { Injectable, signal } from '@angular/core';

export type Tema = 'light' | 'dark';

/** Escolha manual de tema; sem escolha, o CSS segue prefers-color-scheme. Só chamar no browser. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly escolha = signal<Tema | null>(null);

  /** null volta a seguir o sistema. */
  definir(t: Tema | null): void {
    if (t) document.documentElement.dataset['theme'] = t;
    else delete document.documentElement.dataset['theme'];
    this.escolha.set(t);
    try {
      if (t) localStorage.setItem('sa-tema', t);
      else localStorage.removeItem('sa-tema');
    } catch {
      /* armazenamento indisponível */
    }
  }

  alternar(): void {
    const atual =
      document.documentElement.dataset['theme'] ??
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    this.definir(atual === 'dark' ? 'light' : 'dark');
  }
}
