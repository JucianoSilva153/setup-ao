import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable } from 'rxjs';

/**
 * Cliente tipado da API v1 (docs/desenvolvimento/api-v1.md).
 * Ainda não está ligado ao Store: é o primeiro passo para trocar os dados de exemplo.
 * Os pedidos levam o cookie de sessão (withCredentials) porque a API vive noutro host.
 */
export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => 'http://localhost:5014/api/v1',
});

export interface UserMini { id: string; handle: string; name: string; avatar: number }
export interface Eu {
  id: string; handle: string; name: string; email: string; bio: string; location: string; avatar: number;
  role: 'utilizador' | 'admin'; emailPrefs: { conversa: boolean; reacoes: boolean; resumo: boolean }; provider?: string;
}
export interface Perfil {
  id: string; handle: string; name: string; bio: string; location: string; avatar: number;
  seguidores: number; aSeguir: number; respostasUteis: number; versoes: number; sigo: boolean; createdAt: string;
}
export interface AquisicaoApi {
  origin: string; storeId?: string; store?: string; date?: string; condition: string;
  amount: number; currency: 'AOA' | 'USD' | 'EUR'; rate: number; priceAoa: number; freight: number; taxes: number;
}
export interface ItemApi {
  id: string; position: number; productId?: string; name: string; short: string; brand?: string;
  category: string; acquisition: AquisicaoApi; pin?: { photoId: string; x: number; y: number };
}
export interface FotoApi { id: string; imageId: string; status: string; src?: string; thumb?: string; width?: number; height?: number }
export interface VersaoApi {
  id: string; setupId: string; user: UserMini; n: number; atual: boolean; title: string; change: string;
  description: string; nicho: string; location: string; tags: string[]; createdAt: string; total: number;
  items: ItemApi[]; photos: FotoApi[];
  contagens: { gosto: number; inspirador: number; guardados: number; comentarios: number };
  eu?: { gosto: boolean; inspirador: boolean; guardado: boolean };
  provaSocial: { seguidos: UserMini[]; outros: UserMini[]; total: number };
  destaque?: { id: string; user: UserMini; body: string; createdAt: string };
}
export interface VersaoResumo { id: string; n: number; title: string; change: string; createdAt: string; total: number; pecas: number }
export interface ComentarioApi {
  id: string; versionId: string; user?: UserMini; parentId?: string; itemId?: string; body?: string;
  createdAt: string; removido: boolean; gostos: number; gostei: boolean; helpfulReplyId?: string;
  queremSaber: number; queroSaber: boolean; respostas: ComentarioApi[];
}
export interface VersaoRef { id: string; n: number; title: string; user: UserMini }
export interface PerguntaApi { comment: ComentarioApi; version: VersaoRef; tema: string; respostas: number }
export interface NotificacaoApi {
  id: string; actor: UserMini; type: string; text: string; link: string; fragment?: string; createdAt: string; readAt?: string;
}
export interface ColecaoApi { id: string; name: string; total: number; versionIds: string[]; updatedAt: string }
export interface ProdutoApi { id: string; name: string; brand?: string; category?: string; status: string; mergedInto?: string; createdAt: string }
export interface PaginaOffset<T> { itens: T[]; pagina: number; tamanho: number; total: number }
export interface DenunciaApi { id: string; target: string; targetId: string; reason: string; details: string; reporter: UserMini; createdAt: string; status: string }
export interface RegistoApi { id: string; admin: UserMini; action: string; text: string; createdAt: string }
export interface Pagina<T> { itens: T[]; seguinte: string | null }
export interface FeedResposta extends Pagina<VersaoApi> { porNicho?: Record<string, number> }
export interface FiltrosFeed {
  q?: string; nicho?: string; min?: number; max?: number; origem?: string; peca?: string; cidade?: string;
  ordem?: 'recentes' | 'reagidos' | 'guardados'; cursor?: string;
}
export interface PecaPublicar {
  productId?: string; name: string; category: string;
  acquisition: { origin: string; store?: string; date?: string; condition?: string; amount: number; currency: string; rate: number; freight: number; taxes: number };
  pin?: { photo: number; x: number; y: number };
}
export interface Publicar {
  title: string; change?: string; description?: string; nicho: string; location?: string;
  tags: string[]; photos: string[]; items: PecaPublicar[];
}

/** Chave estável por ação: um retry de rede reenvia a mesma e o servidor não duplica. */
export const novaChave = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);
  private readonly o = { withCredentials: true };

  private get<T>(url: string, params?: Record<string, string | number | boolean | undefined | null>): Observable<T> {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(params ?? {})) if (v !== undefined && v !== null && v !== '') p = p.set(k, String(v));
    return this.http.get<T>(this.base + url, { ...this.o, params: p });
  }
  private post<T>(url: string, body: unknown = {}, chave?: string): Observable<T> {
    const headers = chave ? new HttpHeaders({ 'Idempotency-Key': chave }) : undefined;
    return this.http.post<T>(this.base + url, body, { ...this.o, headers });
  }
  private put<T>(url: string, body: unknown = {}): Observable<T> {
    return this.http.put<T>(this.base + url, body, this.o);
  }
  private patch<T>(url: string, body: unknown): Observable<T> {
    return this.http.patch<T>(this.base + url, body, this.o);
  }
  private del<T>(url: string): Observable<T> {
    return this.http.delete<T>(this.base + url, this.o);
  }

  // Sessão
  me = () => this.get<Eu>('/auth/me');
  entrar = (email: string, password: string) => this.post<Eu>('/auth/login', { email, password });
  registar = (b: { email: string; password: string; displayName: string; handle: string }) => this.post<Eu>('/auth/register', b);
  sair = () => this.post<void>('/auth/logout');
  handleLivre = (h: string) => this.get<{ handle: string; livre: boolean }>(`/auth/handle/${encodeURIComponent(h)}`);
  recuperar = (email: string) => this.post<void>('/auth/recuperar', { email });
  redefinir = (email: string, token: string, password: string) => this.post<void>('/auth/redefinir', { email, token, password });

  // Perfil e seguir
  perfil = (h: string) => this.get<Perfil>(`/utilizadores/${h}`);
  seguir = (h: string) => this.put<void>(`/utilizadores/${h}/seguir`);
  deixarDeSeguir = (h: string) => this.del<void>(`/utilizadores/${h}/seguir`);
  visto = (h: string) => this.post<void>(`/utilizadores/${h}/visto`);
  atualizarPerfil = (b: Partial<Pick<Eu, 'name' | 'handle' | 'bio' | 'location' | 'avatar'>>) => this.patch<Eu>('/me', b);
  preferencias = (b: Eu['emailPrefs']) => this.put<Eu['emailPrefs']>('/me/preferencias-email', b);
  novidades = () => this.get<{ user: UserMini; version: VersaoRef; createdAt: string; nova: boolean }[]>('/me/novidades');
  sugestoes = () => this.get<UserMini[]>('/me/sugestoes');

  // Setups
  feed = (f: FiltrosFeed) => this.get<FeedResposta>('/feed', { ...f });
  cidades = () => this.get<string[]>('/feed/cidades');
  setup = (h: string) => this.get<{ user: Perfil; atual?: VersaoApi; versoes: VersaoResumo[] }>(`/setups/${h}`);
  versao = (h: string, n: number) => this.get<VersaoApi>(`/setups/${h}/versoes/${n}`);
  lote = (ids: string[]) => this.post<VersaoApi[]>('/versoes/lote', ids);
  publicar = (b: Publicar, chave: string) => this.post<VersaoApi>('/setup/versoes', b, chave);
  apagarVersao = (id: string) => this.del<void>(`/versoes/${id}`);

  // Imagens (upload direto para o bucket)
  pedirUpload = (contentType: string, tamanho: number) =>
    this.post<{ imageId: string; uploadUrl: string; contentType: string; expiraEm: string }>('/imagens', { contentType, tamanho });
  confirmarUpload = (id: string) => this.post<{ id: string; status: string; src?: string; thumb?: string }>(`/imagens/${id}/confirmar`);
  /** PUT direto para o bucket: sem cookie e sem passar pelo backend. */
  enviarParaBucket = (url: string, f: Blob, contentType: string) =>
    this.http.put(url, f, { headers: new HttpHeaders({ 'Content-Type': contentType }), reportProgress: true, observe: 'events' });

  // Conversa
  comentarios = (versaoId: string) => this.get<ComentarioApi[]>(`/versoes/${versaoId}/comentarios`);
  comentar = (versaoId: string, b: { body: string; parentId?: string; itemId?: string }, chave: string) =>
    this.post<ComentarioApi>(`/versoes/${versaoId}/comentarios`, b, chave);
  apagarComentario = (id: string) => this.del<void>(`/comentarios/${id}`);
  gostarComentario = (id: string, on: boolean) => (on ? this.put<void>(`/comentarios/${id}/gosto`) : this.del<void>(`/comentarios/${id}/gosto`));
  queroSaber = (id: string, on: boolean) => (on ? this.put<void>(`/comentarios/${id}/quero-saber`) : this.del<void>(`/comentarios/${id}/quero-saber`));
  marcarUtil = (perguntaId: string, replyId: string | null) =>
    replyId ? this.put<void>(`/comentarios/${perguntaId}/resposta-util`, { replyId }) : this.del<void>(`/comentarios/${perguntaId}/resposta-util`);
  perguntas = (abertas: boolean, cursor?: string) => this.get<Pagina<PerguntaApi>>('/perguntas', { abertas, cursor });

  // Reações, guardados, coleções, denúncias
  reagir = (versaoId: string, tipo: 'gosto' | 'inspirador', on: boolean) =>
    on ? this.put<void>(`/versoes/${versaoId}/reacoes/${tipo}`) : this.del<void>(`/versoes/${versaoId}/reacoes/${tipo}`);
  guardar = (versaoId: string, on: boolean) => (on ? this.put<void>(`/versoes/${versaoId}/guardado`) : this.del<void>(`/versoes/${versaoId}/guardado`));
  guardados = (cursor?: string) => this.get<Pagina<VersaoApi>>('/me/guardados', { cursor });
  colecoes = () => this.get<ColecaoApi[]>('/me/colecoes');
  colecao = (id: string) => this.get<{ colecao: ColecaoApi; versoes: VersaoApi[] }>(`/colecoes/${id}`);
  criarColecao = (name: string, versionId?: string) => this.post<ColecaoApi>('/me/colecoes', { name, versionId });
  renomearColecao = (id: string, name: string) => this.patch<void>(`/colecoes/${id}`, { name });
  apagarColecao = (id: string) => this.del<void>(`/colecoes/${id}`);
  naColecao = (id: string, versaoId: string, on: boolean) =>
    on ? this.put<void>(`/colecoes/${id}/versoes/${versaoId}`) : this.del<void>(`/colecoes/${id}/versoes/${versaoId}`);
  denunciar = (b: { target: 'setup' | 'comentario' | 'utilizador'; targetId: string; reason: string; details?: string }) =>
    this.post<void>('/denuncias', b);

  // Notificações
  notificacoes = (cursor?: string) => this.get<Pagina<NotificacaoApi>>('/me/notificacoes', { cursor });
  porLer = () => this.get<{ porLer: number }>('/me/notificacoes/por-ler');
  lerNotificacao = (id: string) => this.post<void>(`/me/notificacoes/${id}/lida`);
  lerTodas = () => this.post<void>('/me/notificacoes/lidas');

  // Catálogo
  sugerirProdutos = (q: string, categoria?: string) => this.get<ProdutoApi[]>('/produtos/sugestoes', { q, categoria });
  produto = (id: string) => this.get<{ produto: ProdutoApi; setups: number; donos: UserMini[]; min: number; max: number }>(`/produtos/${id}`);
  sugerirLojas = (q: string) => this.get<{ id: string; name: string; verified: boolean }[]>('/lojas/sugestoes', { q });
  citacoesLoja = (nome: string) => this.get<{ nome: string; setups: number }>('/lojas/citacoes', { nome });

  // Admin
  adminProdutos = (pagina = 1) => this.get<PaginaOffset<{ produto: ProdutoApi; pecas: number }>>('/admin/produtos', { pagina, tamanho: 100 });
  adminDenuncias = (pagina = 1) => this.get<PaginaOffset<DenunciaApi>>('/admin/denuncias', { pagina, tamanho: 100 });
  adminRegisto = (pagina = 1) => this.get<PaginaOffset<RegistoApi>>('/admin/registo', { pagina, tamanho: 100 });
  adminConfirmar = (id: string) => this.post<void>(`/admin/produtos/${id}/confirmar`);
  adminEditar = (id: string, brand: string | undefined, category: string) => this.patch<void>(`/admin/produtos/${id}`, { brand, category });
  adminFundir = (id: string, destinoId: string) => this.post<void>(`/admin/produtos/${id}/fundir`, { destinoId });
  adminFecharDenuncia = (id: string, status: string, remover: boolean) => this.post<void>(`/admin/denuncias/${id}/fechar`, { status, remover });
}
