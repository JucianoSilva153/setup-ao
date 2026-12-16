import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter } from 'rxjs';
import { Store } from './core/store';
import { Ui } from './core/ui';
import { Folhas } from './shared/folhas';
import { Icon } from './shared/icon';
import { Avatar, Logo } from './shared/ui-parts';
import { ThemeService } from './theme';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Icon, Avatar, Logo, Folhas],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly store = inject(Store);
  protected readonly ui = inject(Ui);
  protected readonly tema = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly barra = signal<'normal' | 'nenhuma' | 'foco'>('normal');
  protected readonly semRede = signal(false);
  protected readonly q = signal('');
  /** O feed tem o seu próprio menu no desktop. */
  protected readonly naInicio = signal(true);
  protected readonly meuSetup = computed(() => {
    const me = this.store.me();
    return me && this.store.atual(me.id);
  });

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      let r = this.route.snapshot;
      let barra = r.data['barra'];
      while (r.firstChild) {
        r = r.firstChild;
        barra = r.data['barra'] ?? barra;
      }
      this.barra.set(barra ?? 'normal');
      this.q.set(r.queryParamMap.get('q') ?? '');
      this.naInicio.set(this.router.url.split(/[?#]/)[0] === '/');
    });
    // Os dados guardados entram depois da hidratação, para o HTML do servidor bater certo.
    afterNextRender(() => {
      this.store.carregar();
      this.semRede.set(!navigator.onLine);
      addEventListener('offline', () => this.semRede.set(true));
      addEventListener('online', () => {
        this.semRede.set(false);
        this.ui.toast('Ligação de volta');
      });
      addEventListener('keydown', (e) => {
        const alvo = e.target as HTMLElement;
        if (e.key !== '/' || /INPUT|TEXTAREA|SELECT/.test(alvo.tagName)) return;
        const campo = document.getElementById('pesquisa-topo');
        if (campo?.offsetParent) {
          e.preventDefault();
          campo.focus();
        }
      });
    });
  }

  protected pesquisar(e: Event): void {
    e.preventDefault();
    this.router.navigate(['/'], {
      queryParams: { q: this.q().trim() || null },
      queryParamsHandling: 'merge',
    });
  }
}
