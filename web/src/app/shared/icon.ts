import { Component, computed, input } from '@angular/core';

/** Ícones de docs/design/icons num só `d` por ícone; os que faltam seguem o desenho da Lucide. */
const ICONES = {
  colecoes:
    'M5 3h4a2 2 0 012 2v4a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zM15 3h4a2 2 0 012 2v4a2 2 0 01-2 2h-4a2 2 0 01-2-2V5a2 2 0 012-2zM5 13h4a2 2 0 012 2v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4a2 2 0 012-2zM15 13h4a2 2 0 012 2v4a2 2 0 01-2 2h-4a2 2 0 01-2-2v-4a2 2 0 012-2z',
  comentar: 'M21 12a8 8 0 01-12 7l-5 1 1-4a8 8 0 1116-4z',
  energia: 'M13 2L4 14h7l-1 8 9-12h-7z',
  expandir: 'M6 9l6 6 6-6',
  fechar: 'M6 6l12 12M18 6L6 18',
  filtros: 'M4 6h16M7 12h10M10 18h4',
  gosto: 'M12 21l-8-8a5 5 0 017-7l1 1 1-1a5 5 0 017 7z',
  guardar: 'M6 3h12v18l-6-4-6 4z',
  importado: 'M3 12h13M12 7l5 5-5 5M21 4v16',
  inicio: 'M3 10l9-7 9 7v11H3z',
  inspirador: 'M12 3l2.6 5.6 6 .6-4.5 4 1.3 6-5.4-3.2-5.4 3.2 1.3-6-4.5-4 6-.6z',
  local: 'M12 21s7-6.5 7-12a7 7 0 10-14 0c0 5.5 7 12 7 12zM9.5 9a2.5 2.5 0 105 0 2.5 2.5 0 10-5 0',
  loja: 'M4 9l1-5h14l1 5M4 9h16v11H4zM9 20v-6h6v6',
  notificacoes: 'M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 004 0',
  perfil: 'M8 8a4 4 0 108 0 4 4 0 10-8 0M4 21c1-4 4-6 8-6s7 2 8 6',
  pesquisar: 'M4 11a7 7 0 1014 0 7 7 0 10-14 0M20 20l-4-4',
  publicar: 'M12 5v14M5 12h14',
  util: 'M20 6L9 17l-5-5',
  segundaMao: 'M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5',
  versao: 'M6 3v12M15 6a3 3 0 106 0 3 3 0 10-6 0M3 18a3 3 0 106 0 3 3 0 10-6 0M18 9a9 9 0 01-9 9',
  voltar: 'M15 5l-7 7 7 7',
  avancar: 'M9 5l7 7-7 7',
  partilhar: 'M4 12v7a2 2 0 002 2h12a2 2 0 002-2v-7M16 6l-4-4-4 4M12 2v14',
  mais: 'M5 12h.01M12 12h.01M19 12h.01',
  sol: 'M8 12a4 4 0 108 0 4 4 0 10-8 0M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  lua: 'M21 13a9 9 0 11-10-10 7 7 0 0010 10z',
  sair: 'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9',
  foto: 'M4 7h3l2-3h6l2 3h3a1 1 0 011 1v11a1 1 0 01-1 1H4a1 1 0 01-1-1V8a1 1 0 011-1zM8.5 13a3.5 3.5 0 107 0 3.5 3.5 0 10-7 0',
  apagar: 'M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 11v6M14 11v6',
  editar: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z',
  escudo: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  denunciar: 'M4 22V4s1-1 4-1 5 2 8 2 4-1 4-1v11s-1 1-4 1-5-2-8-2-4 1-4 1',
  fundir: 'M6 3v6a6 6 0 006 6 6 6 0 006-6V3M12 15v6M9 18l3 3 3-3',
  definicoes: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h10M18 18h2M14 4v4M8 10v4M14 16v4',
  info: 'M3 12a9 9 0 1018 0 9 9 0 10-18 0M12 11v5M12 8h.01',
  repetir: 'M20 12a8 8 0 11-2.5-5.8L20 8M20 3v5h-5',
  semRede:
    'M2 2l20 20M8.5 16.4a5 5 0 017 0M5 12.9a10 10 0 015-2.7M19 12.9a10 10 0 00-3-2.1M2 8.8a15 15 0 014.2-2.6M22 8.8A15 15 0 0011 5M12 20h.01',
} as const;
export type NomeIcone = keyof typeof ICONES;

@Component({
  selector: 'sa-icon',
  template: `<svg
    viewBox="0 0 24 24"
    [attr.fill]="preenchido() ? 'currentColor' : 'none'"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    [style.width.px]="size()"
    [style.height.px]="size()"
  >
    <path [attr.d]="d()" />
  </svg>`,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }
  `,
})
export class Icon {
  readonly name = input.required<NomeIcone>();
  readonly size = input(18);
  /** Ícone cheio, para estados ligados (gosto dado, guardado). */
  readonly preenchido = input(false);
  protected readonly d = computed(() => ICONES[this.name()]);
}
