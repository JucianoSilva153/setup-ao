import { Injectable, signal } from '@angular/core';
import { AlvoDenuncia } from './models';

export interface Toast {
  texto: string;
  acao?: string;
  executar?: () => void;
}
export interface AlvoDenunciaUi {
  target: AlvoDenuncia;
  targetId: string;
  label: string;
  link: string;
}

/** Estado global da interface: avisos e folhas que podem abrir em qualquer tela. */
@Injectable({ providedIn: 'root' })
export class Ui {
  readonly aviso = signal<Toast | null>(null);
  /** Motivo a mostrar na folha "Entra para…"; null = fechada. */
  readonly pedirSessao = signal<string | null>(null);
  /** Versão a pôr numa coleção. */
  readonly guardarVersao = signal<string | null>(null);
  readonly denuncia = signal<AlvoDenunciaUi | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  toast(texto: string, acao?: string, executar?: () => void): void {
    clearTimeout(this.timer);
    this.aviso.set({ texto, acao, executar });
    this.timer = setTimeout(() => this.aviso.set(null), 5000);
  }

  async partilhar(titulo: string, caminho: string): Promise<void> {
    const url = location.origin + caminho;
    try {
      if (navigator.share) return await navigator.share({ title: titulo, url });
      await navigator.clipboard.writeText(url);
      this.toast('Endereço copiado');
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        this.toast(`Não deu para copiar. O endereço é ${url}`);
    }
  }
}
