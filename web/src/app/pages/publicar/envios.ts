import { Injectable, computed, inject, signal } from '@angular/core';
import { Store } from '../../core/store';
import { Ui } from '../../core/ui';

interface Envio {
  pct: number;
  parado: boolean;
}
const LADO_MAX = 1000;

/**
 * Envio de fotos SIMULADO. Na versão final, cada ficheiro vai direto do browser para o
 * object storage com um URL pré-assinado (Fase 5) e o servidor gera as miniaturas.
 * Aqui a foto é reduzida no browser e o progresso é fingido, com uma quebra de rede na primeira.
 */
@Injectable()
export class Envios {
  private readonly store = inject(Store);
  private readonly ui = inject(Ui);
  private readonly mapa = signal<Record<string, Envio>>({});
  private jaFalhou = false;

  readonly aEnviar = computed(() => Object.values(this.mapa()));
  readonly texto = computed(() => {
    const l = this.aEnviar();
    if (!l.length) return '';
    const pct = Math.round(l.reduce((s, e) => s + e.pct, 0) / l.length);
    const quem = l.length === 1 ? '1 foto' : `${l.length} fotos`;
    return l.some((e) => e.parado)
      ? `A rede caiu aos ${pct}%. Voltamos a tentar e continua de onde parou.`
      : `${quem} a enviar (${pct}%). Se a rede cair, continua de onde parou.`;
  });
  envio(id: string): Envio | undefined {
    return this.mapa()[id];
  }

  async juntar(ficheiros: File[]): Promise<void> {
    for (const f of ficheiros) {
      const livres = 8 - (this.store.rascunho()?.photos.length ?? 0);
      if (livres <= 0) return this.ui.toast('Cada versão leva até 8 fotos');
      try {
        const src = await this.reduzir(f);
        const id = this.store.novaPecaId();
        this.store.mudarRascunho({
          photos: [...(this.store.rascunho()?.photos ?? []), { id, src }],
        });
        this.enviar(id);
      } catch {
        this.ui.toast(`Não deu para abrir «${f.name}». Escolhe um JPG, PNG ou WebP.`);
      }
    }
  }

  /** Desenhar num canvas também deita fora o EXIF, incluindo a localização. */
  private async reduzir(f: File): Promise<string> {
    const img = await createImageBitmap(f);
    const k = Math.min(1, LADO_MAX / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    img.close();
    return c.toDataURL('image/webp', 0.75);
  }

  private enviar(id: string): void {
    const por = (e: Envio | null) =>
      this.mapa.update((m) => {
        const n = { ...m };
        if (e) n[id] = e;
        else delete n[id];
        return n;
      });
    let pct = 0;
    const passo = () => {
      pct += 10;
      if (pct >= 100) return por(null);
      if (pct === 60 && !this.jaFalhou) {
        this.jaFalhou = true;
        por({ pct, parado: true });
        setTimeout(passo, 2000);
        return;
      }
      por({ pct, parado: false });
      setTimeout(passo, 250);
    };
    por({ pct: 0, parado: false });
    setTimeout(passo, 250);
  }
}
