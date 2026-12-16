import { HttpEventType } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom, last, tap } from 'rxjs';
import { Api } from '../../core/api';
import { Store } from '../../core/store';
import { Ui } from '../../core/ui';

interface Envio {
  pct: number;
  parado: boolean;
}
/** Pré-visualização guardada no rascunho (localStorage). */
const LADO_PREVIA = 1000;
/** O que sobe para o bucket: o servidor gera daqui as versões de 480 e 1280 px. */
const LADO_ENVIO = 1600;
const TENTATIVAS = 4;

/**
 * Envio de fotos direto para o object storage (Fase 5):
 * 1. a foto é reduzida no browser (poupa dados móveis e deita fora o EXIF, incluindo a localização);
 * 2. a API dá um URL PUT pré-assinado; o ficheiro sobe sem passar pelo backend;
 * 3. a API confirma que chegou e põe as miniaturas na fila. A foto fica com `imageId`.
 * Se a rede cair, tenta de novo com espera crescente; o ficheiro fica em memória para
 * se poder reenviar enquanto a página estiver aberta.
 */
@Injectable()
export class Envios {
  private readonly store = inject(Store);
  private readonly api = inject(Api);
  private readonly ui = inject(Ui);
  private readonly mapa = signal<Record<string, Envio>>({});
  private readonly ficheiros = new Map<string, Blob>();

  readonly aEnviar = computed(() => Object.values(this.mapa()));
  readonly texto = computed(() => {
    const l = this.aEnviar();
    if (!l.length) return '';
    const pct = Math.round(l.reduce((s, e) => s + e.pct, 0) / l.length);
    const quem = l.length === 1 ? '1 foto' : `${l.length} fotos`;
    return l.some((e) => e.parado)
      ? `A rede caiu aos ${pct}%. Vamos tentar de novo sozinhos.`
      : `${quem} a enviar (${pct}%). Se a rede cair, tentamos de novo.`;
  });
  envio(id: string): Envio | undefined {
    return this.mapa()[id];
  }
  /** Fotos do rascunho que ainda não chegaram ao armazenamento. */
  readonly porEnviar = computed(
    () => this.store.rascunho()?.photos.filter((f) => !f.imageId && !this.mapa()[f.id]) ?? [],
  );

  async juntar(ficheiros: File[]): Promise<void> {
    for (const f of ficheiros) {
      const livres = 8 - (this.store.rascunho()?.photos.length ?? 0);
      if (livres <= 0) return this.ui.toast('Cada versão leva até 8 fotos');
      try {
        const img = await createImageBitmap(f);
        const src = await paraDataUrl(await reduzir(img, LADO_PREVIA, 0.75));
        const blob = await reduzir(img, LADO_ENVIO, 0.82);
        img.close();
        const id = this.store.novaPecaId();
        this.ficheiros.set(id, blob);
        this.store.mudarRascunho({
          photos: [...(this.store.rascunho()?.photos ?? []), { id, src }],
        });
        void this.enviar(id);
      } catch {
        this.ui.toast(`Não deu para abrir «${f.name}». Escolhe um JPG, PNG ou WebP.`);
      }
    }
  }

  /** Reenvia uma foto que ficou a meio. Depois de recarregar a página, é preciso escolhê-la de novo. */
  reenviar(id: string): void {
    if (this.ficheiros.has(id)) void this.enviar(id);
    else this.ui.toast('Esta foto perdeu-se ao recarregar a página. Tira-a e junta-a de novo.');
  }

  private por(id: string, e: Envio | null): void {
    this.mapa.update((m) => {
      const n = { ...m };
      if (e) n[id] = e;
      else delete n[id];
      return n;
    });
  }

  private async enviar(id: string): Promise<void> {
    const blob = this.ficheiros.get(id);
    if (!blob) return;
    this.por(id, { pct: 0, parado: false });
    for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
      try {
        const u = await firstValueFrom(this.api.pedirUpload('image/webp', blob.size));
        await firstValueFrom(
          this.api.enviarParaBucket(u.uploadUrl, blob, u.contentType).pipe(
            tap((ev) => {
              if (ev.type === HttpEventType.UploadProgress && ev.total)
                this.por(id, { pct: Math.round((ev.loaded / ev.total) * 95), parado: false });
            }),
            last(),
          ),
        );
        await firstValueFrom(this.api.confirmarUpload(u.imageId));
        this.ficheiros.delete(id);
        this.por(id, null);
        // A foto pode ter sido tirada do rascunho entretanto.
        const fotos = this.store.rascunho()?.photos ?? [];
        if (fotos.some((f) => f.id === id))
          this.store.mudarRascunho({
            photos: fotos.map((f) => (f.id === id ? { ...f, imageId: u.imageId } : f)),
          });
        return;
      } catch (e) {
        const status = (e as { status?: number }).status ?? 0;
        // 4xx da API (tipo ou tamanho inválido, sem sessão): não adianta repetir.
        if (status >= 400 && status < 500 && status !== 408 && status !== 429) {
          this.por(id, null);
          this.ui.toast(
            status === 401 ? 'Entra outra vez para enviar fotos.' : 'Esta foto não foi aceite.',
          );
          return;
        }
        const atual = this.mapa()[id]?.pct ?? 0;
        this.por(id, { pct: atual, parado: true });
        if (tentativa < TENTATIVAS) await esperar(2000 * 2 ** (tentativa - 1));
      }
    }
    this.por(id, null);
    this.ui.toast('A foto não foi enviada. Toca nela para tentar de novo.');
  }
}

/** Desenhar num canvas também deita fora o EXIF, incluindo a localização. */
function reduzir(img: ImageBitmap, lado: number, qualidade: number): Promise<Blob> {
  const k = Math.min(1, lado / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, falha) =>
    c.toBlob((b) => (b ? ok(b) : falha(new Error('canvas'))), 'image/webp', qualidade),
  );
}
function paraDataUrl(b: Blob): Promise<string> {
  return new Promise((ok, falha) => {
    const r = new FileReader();
    r.onload = () => ok(r.result as string);
    r.onerror = () => falha(r.error);
    r.readAsDataURL(b);
  });
}
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));
