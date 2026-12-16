import {
  Component,
  DestroyRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { kz, lerNumero, plural, similaridade, valorOriginal } from '../../../core/format';
import {
  CAMBIO,
  CATEGORIAS,
  ESTADOS,
  Item,
  Moeda,
  ORIGENS,
  Origem,
  PecaEmCurso,
  Product,
  grupoOrigem,
} from '../../../core/models';
import { Api } from '../../../core/api';
import { Store } from '../../../core/store';
import { Ui } from '../../../core/ui';
import { Icon } from '../../../shared/icon';
import { SetupPhoto } from '../../../shared/ui-parts';

type Form = Omit<PecaEmCurso, 'rota'>;
const txt = (n: number) => (n ? valorOriginal(n) : '');
/** Espera entre teclas antes de gravar o formulário no rascunho. */
const ESPERA_GRAVAR = 400;

@Component({
  selector: 'sa-peca',
  imports: [FormsModule, RouterLink, Icon, SetupPhoto],
  templateUrl: './peca.html',
  styleUrl: './peca.css',
})
export class Peca {
  protected readonly store = inject(Store);
  private readonly ui = inject(Ui);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  readonly id = input.required<string>();
  protected readonly kz = kz;
  protected readonly txt = txt;
  protected readonly plural = plural;
  protected readonly categorias = CATEGORIAS;
  protected readonly origens = ORIGENS;
  protected readonly estados = ESTADOS;
  protected readonly cambioDe = CAMBIO;
  protected readonly moedas: { v: Moeda; nome: string }[] = [
    { v: 'AOA', nome: 'Kwanza' },
    { v: 'USD', nome: 'Dólar' },
    { v: 'EUR', nome: 'Euro' },
  ];
  protected readonly hoje = new Date().toISOString().slice(0, 7);

  protected readonly f = linkedSignal<string, Form>({
    source: this.id,
    computation: (id) => untracked(() => this.abrir(id)),
  });
  /** Se o formulário veio de uma peça a meio, guardada antes de sair ou de a rede cair. */
  protected readonly recuperada = linkedSignal<string, boolean>({
    source: this.id,
    computation: (id) => untracked(() => this.store.rascunho()?.pecaEmCurso?.rota === id),
  });
  protected readonly criar = signal(false);
  protected readonly tentou = signal(false);
  protected readonly fotos = computed(() => this.store.rascunho()?.photos ?? []);
  protected readonly fotoId = linkedSignal<string, string | undefined>({
    source: this.id,
    computation: () => untracked(() => this.f().pin?.photoId),
  });
  protected readonly foto = computed(
    () => this.fotos().find((x) => x.id === this.fotoId()) ?? this.fotos()[0],
  );
  protected readonly simbolo = computed(() => (this.f().moeda === 'AOA' ? 'Kz' : this.f().moeda));
  protected readonly comunidade = computed(() =>
    this.f().produtoId ? this.store.sobreProduto(this.f().produtoId!) : null,
  );
  protected readonly sugestoes = computed(() => {
    const q = this.f().nome;
    return this.store
      .products()
      .filter((p) => p.status !== 'fundido')
      .map((p) => ({ p, s: similaridade(q, `${p.brand} ${p.name}`) }))
      .filter((x) => x.s > 0.35)
      .sort((a, b) => b.s - a.s)
      .slice(0, 4)
      .map((x) => x.p);
  });
  protected readonly contas = computed(() => {
    const f = this.f();
    const valor = lerNumero(f.preco);
    const cambio = f.moeda === 'AOA' ? 1 : lerNumero(f.cambio);
    const aoa = Math.round(valor * cambio);
    const frete = f.importacao ? lerNumero(f.frete) : 0;
    const taxas = f.importacao ? lerNumero(f.taxas) : 0;
    return { valor, cambio, aoa, frete, taxas, total: aoa + frete + taxas };
  });
  private readonly erros = computed<Record<string, string>>(() => ({
    nome: this.f().nome.trim().length > 1 ? '' : 'Escreve a marca e o modelo.',
    data:
      /^\d{4}-(0[1-9]|1[0-2])$/.test(this.f().data) && this.f().data <= this.hoje
        ? ''
        : 'Escolhe um mês até hoje.',
    preco:
      this.contas().valor > 0 || this.f().origem === 'Presente' ? '' : 'Escreve quanto pagaste.',
    cambio: this.contas().cambio > 0 ? '' : 'Escreve o câmbio.',
  }));

  private timer?: ReturnType<typeof setTimeout>;

  private readonly api = inject(Api);

  constructor() {
    // Sugestões do catálogo e lojas já citadas, pedidas à API com uma pequena espera.
    effect((limpar) => {
      const q = this.f().nome.trim();
      const cat = this.f().categoria;
      if (q.length < 2 || this.f().produtoId) return;
      const t = setTimeout(() => {
        this.api.sugerirProdutos(q, cat).subscribe({
          next: (l) =>
            this.store.conhecerProdutos(
              l.map((x) => ({
                id: x.id,
                name: x.name,
                brand: x.brand ?? '',
                category: (x.category ?? cat) as Item['category'],
                status: x.status as 'pendente' | 'confirmado' | 'fundido',
                mergedInto: x.mergedInto,
                createdAt: x.createdAt,
              })),
            ),
          error: () => undefined,
        });
      }, 300);
      limpar(() => clearTimeout(t));
    });
    effect((limpar) => {
      const q = this.f().loja.trim();
      if (q.length < 2) return;
      const t = setTimeout(() => {
        this.api.sugerirLojas(q).subscribe({
          next: (l) => this.store.conhecerLojas(l.map((x) => ({ id: x.id, name: x.name }))),
          error: () => undefined,
        });
      }, 300);
      limpar(() => clearTimeout(t));
    });
    // Ao sair da tela antes da espera acabar, grava já o que ficou por gravar.
    inject(DestroyRef).onDestroy(() => {
      if (this.timer) this.gravar();
    });
  }

  protected erro(k: string): string {
    return this.tentou() ? this.erros()[k] : '';
  }

  /** Muda o formulário e grava-o no rascunho, para não se perder se a página fechar. */
  protected por(x: Partial<Form>): void {
    this.f.update((f) => ({ ...f, ...x }));
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.gravar(), ESPERA_GRAVAR);
  }
  private gravar(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.store.mudarRascunho({ pecaEmCurso: { ...this.f(), rota: this.id() } });
  }
  private esquecer(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (this.store.rascunho()?.pecaEmCurso) this.store.mudarRascunho({ pecaEmCurso: undefined });
    this.recuperada.set(false);
  }
  protected descartar(): void {
    const f = this.f();
    this.esquecer();
    this.tentou.set(false);
    this.f.set(this.vazio());
    this.ui.toast('Formulário limpo', 'Repor', () => this.por(f));
  }

  private vazio(): Form {
    return {
      id: this.store.novaPecaId(),
      nome: '',
      categoria: 'Computador',
      origem: 'Loja em Luanda',
      loja: '',
      data: this.hoje,
      estado: 'Novo',
      moeda: 'AOA',
      preco: '',
      cambio: '1',
      importacao: false,
      frete: '',
      taxas: '',
    };
  }
  private abrir(id: string): Form {
    const d = this.store.rascunho();
    if (d?.pecaEmCurso?.rota === id) {
      const { rota: _, ...form } = d.pecaEmCurso;
      return form;
    }
    const i = d?.items.find((x) => x.id === id);
    if (!i) return this.vazio();
    const a = i.acquisition;
    const loja = this.store.loja(i);
    return {
      id: i.id,
      nome: this.store.nome(i),
      produtoId: i.productId,
      categoria: i.category,
      origem: a.origin,
      loja: loja === '—' ? '' : loja,
      data: a.date,
      estado: a.condition,
      moeda: a.currency,
      preco: txt(a.amount),
      cambio: txt(a.rate),
      importacao: a.freight + a.taxes > 0,
      frete: txt(a.freight),
      taxas: txt(a.taxes),
      pin: i.pin,
    };
  }
  protected sobre(id: string): string {
    const s = this.store.sobreProduto(id);
    return s.max
      ? `${s.min === s.max ? kz(s.min) : `${kz(s.min)} a ${kz(s.max)}`} · ${plural(s.setups, 'setup', 'setups')}`
      : 'Ainda sem preços';
  }
  protected escolher(p: Product): void {
    this.por({ nome: p.name, produtoId: p.id, categoria: p.category });
  }
  protected origem(o: Origem): void {
    const imp = grupoOrigem(o) === 'Importadas';
    this.por({
      origem: o,
      importacao: imp || this.contas().frete + this.contas().taxas > 0,
      loja: o === 'Presente' ? '' : this.f().loja,
    });
  }
  protected marcar(e: MouseEvent): void {
    if (e.detail === 0) return; // Enter ou espaço no teclado: a posição muda com as setas.
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.fixar(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
  }
  protected mover(e: KeyboardEvent): void {
    const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[
      e.key
    ];
    if (!d) return;
    e.preventDefault();
    const p = this.f().pin?.photoId === this.foto()?.id ? this.f().pin! : { x: 50, y: 50 };
    this.fixar(p.x + d[0], p.y + d[1]);
  }
  private fixar(x: number, y: number): void {
    const lim = (n: number) => Math.round(Math.min(96, Math.max(4, n)));
    if (this.foto()) this.por({ pin: { photoId: this.foto()!.id, x: lim(x), y: lim(y) } });
  }

  protected guardar(outra: boolean): void {
    this.tentou.set(true);
    if (Object.values(this.erros()).some(Boolean)) {
      afterNextRender(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), {
        injector: this.injector,
      });
      return;
    }
    const f = this.f();
    const c = this.contas();
    const nome = f.nome.trim();
    const igual = this.store
      .products()
      .find((p) => p.status !== 'fundido' && p.name.toLowerCase() === nome.toLowerCase());
    const productId = f.produtoId ?? igual?.id ?? this.store.criarProduto(nome, f.categoria);
    const anterior = this.store.rascunho()!.items.find((i) => i.id === f.id);
    const item: Item = {
      id: f.id,
      productId,
      category: f.categoria,
      pin: f.pin,
      short:
        anterior?.productId === productId
          ? anterior.short
          : nome.split(/\s+/).slice(0, 3).join(' ').slice(0, 24),
      acquisition: {
        origin: f.origem,
        storeId: this.store.lojaPorNome(f.loja),
        date: f.data,
        condition: f.estado,
        amount: c.valor,
        currency: f.moeda,
        rate: c.cambio,
        priceAoa: c.aoa,
        freight: c.frete,
        taxes: c.taxas,
      },
    };
    this.store.guardarPeca(item);
    this.esquecer();
    this.tentou.set(false);
    this.criar.set(false);
    this.ui.toast(anterior ? 'Peça guardada' : `«${nome}» está no recibo`);
    if (!outra) {
      this.router.navigate(['/publicar/pecas']);
      return;
    }
    this.f.set(this.vazio());
    scrollTo({ top: 0 });
    document.getElementById('nome')?.focus();
  }
}
