/** Modelos da interface. Seguem a Fase 4 (docs/arquitecture/05) e a proposta social de 2026-12-14. */

export const NICHOS = ['Programação', 'Gaming', 'Design', 'Estudo', 'Áudio e conteúdo'] as const;
export type Nicho = (typeof NICHOS)[number];

export const CATEGORIAS = [
  'Computador',
  'Monitor',
  'Periféricos',
  'Mobiliário',
  'Energia',
  'Áudio',
  'Rede',
  'Outro',
] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const ORIGENS = [
  'Loja em Luanda',
  'Outra província',
  'Importei',
  'Serviço de importação',
  'Marketplace',
  'Segunda mão',
  'Feito por medida',
  'Presente',
] as const;
export type Origem = (typeof ORIGENS)[number];

/** Grupos usados nos filtros e nas barras "por origem". */
export const GRUPOS_ORIGEM = [
  'Lojas em Angola',
  'Importadas',
  'Segunda mão',
  'Feitas por medida',
  'Presente',
] as const;
export type GrupoOrigem = (typeof GRUPOS_ORIGEM)[number];
export function grupoOrigem(o: Origem): GrupoOrigem {
  switch (o) {
    case 'Importei':
    case 'Serviço de importação':
      return 'Importadas';
    case 'Marketplace':
    case 'Segunda mão':
      return 'Segunda mão';
    case 'Feito por medida':
      return 'Feitas por medida';
    case 'Presente':
      return 'Presente';
    default:
      return 'Lojas em Angola';
  }
}

export const ESTADOS = ['Novo', 'Usado, bom', 'Usado, com marcas', 'Recondicionado'] as const;

export type Moeda = 'AOA' | 'USD' | 'EUR';
/** Câmbio "do dia" para pré-preencher o formulário (valores de exemplo). */
export const CAMBIO: Record<Moeda, number> = { AOA: 1, USD: 912, EUR: 1058 };

export interface User {
  id: string;
  handle: string;
  name: string;
  email: string;
  bio: string;
  location: string;
  avatar: 1 | 2 | 3 | 4;
  role: 'utilizador' | 'admin';
  /** Contagens além do que existe nos dados de exemplo. */
  baseFollowers: number;
  baseHelpful: number;
  emailPrefs: { conversa: boolean; reacoes: boolean; resumo: boolean };
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: Categoria;
  status: 'pendente' | 'confirmado' | 'fundido';
  mergedInto?: string;
  createdAt: string;
}

export interface Store {
  id: string;
  name: string;
}

/** Guarda sempre o valor original E o convertido com o câmbio do momento. */
export interface Acquisition {
  origin: Origem;
  storeId?: string;
  date: string;
  condition: string;
  amount: number;
  currency: Moeda;
  rate: number;
  priceAoa: number;
  freight: number;
  taxes: number;
}

export interface Pin {
  photoId: string;
  x: number;
  y: number;
}

export interface Item {
  id: string;
  productId?: string;
  short: string;
  category: Categoria;
  acquisition: Acquisition;
  pin?: Pin;
}

/** `scene` é uma ilustração enquanto não há fotos reais; `src` é uma foto escolhida pelo utilizador. */
export interface Photo {
  id: string;
  scene?: number;
  src?: string;
  /** Imagem já enviada para o armazenamento (upload direto). Obrigatória para publicar. */
  imageId?: string;
}

export interface SetupVersion {
  id: string;
  userId: string;
  n: number;
  title: string;
  change: string;
  description: string;
  nicho: Nicho;
  location: string;
  tags: string[];
  createdAt: string;
  items: Item[];
  photos: Photo[];
  base: { gosto: number; inspirador: number; guardados: number; comentarios?: number };
}

export interface Comment {
  id: string;
  versionId: string;
  userId: string;
  parentId?: string;
  itemId?: string;
  body: string;
  createdAt: string;
  deletedAt?: string;
  likes: string[];
  baseLikes: number;
  /** Só em comentários de topo. */
  helpfulReplyId?: string;
  followers: string[];
  baseFollowers: number;
}

export type TipoReacao = 'gosto' | 'inspirador';
export interface Reaction {
  versionId: string;
  userId: string;
  type: TipoReacao;
}
export interface Bookmark {
  versionId: string;
  userId: string;
}
export interface Collection {
  id: string;
  userId: string;
  name: string;
  versionIds: string[];
}
export interface Follow {
  from: string;
  to: string;
  lastSeenAt: string;
}

export type TipoNotificacao =
  | 'comentario'
  | 'resposta'
  | 'reacao'
  | 'versao'
  | 'util'
  | 'seguidor'
  | 'pergunta-respondida';
export interface Notification {
  id: string;
  userId: string;
  actorId: string;
  type: TipoNotificacao;
  text: string;
  link: string;
  fragment?: string;
  createdAt: string;
  readAt?: string;
}

export type AlvoDenuncia = 'setup' | 'comentário' | 'utilizador';
export interface Report {
  id: string;
  target: AlvoDenuncia;
  targetId: string;
  label: string;
  link: string;
  reason: string;
  details: string;
  reporterId: string;
  createdAt: string;
  status: 'aberta' | 'resolvida' | 'ignorada';
}

export interface AuditEntry {
  id: string;
  userId: string;
  text: string;
  createdAt: string;
}

/** Formulário de peça a meio, guardado no rascunho a cada alteração para não se perder. */
export interface PecaEmCurso {
  /** Segmento da rota onde estava: 'nova' ou o id da peça a editar. */
  rota: string;
  id: string;
  nome: string;
  produtoId?: string;
  categoria: Categoria;
  origem: Origem;
  loja: string;
  data: string;
  estado: string;
  moeda: Moeda;
  preco: string;
  cambio: string;
  importacao: boolean;
  frete: string;
  taxas: string;
  pin?: Pin;
}

export interface Draft {
  n: number;
  /** Idempotency-Key da publicação deste rascunho. */
  chave?: string;
  baseN?: number;
  baseVersionId?: string;
  title: string;
  change: string;
  description: string;
  nicho: Nicho;
  location: string;
  tags: string[];
  items: Item[];
  photos: Photo[];
  savedAt: string;
  pecaEmCurso?: PecaEmCurso;
}

export interface State {
  users: User[];
  products: Product[];
  stores: Store[];
  versions: SetupVersion[];
  comments: Comment[];
  reactions: Reaction[];
  bookmarks: Bookmark[];
  collections: Collection[];
  follows: Follow[];
  notifications: Notification[];
  reports: Report[];
  audit: AuditEntry[];
  drafts: Record<string, Draft>;
  meId: string | null;
}
