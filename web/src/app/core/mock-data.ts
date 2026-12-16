import {
  Acquisition,
  Categoria,
  Comment,
  Item,
  Nicho,
  Origem,
  Photo,
  Pin,
  Product,
  SetupVersion,
  State,
  Store,
  User,
} from './models';

/** Dados de exemplo. Pessoas, lojas e preços são fictícios. */

const H = 3_600_000;
const ha = (horas: number) => new Date(Date.now() - horas * H).toISOString();
const DIA = 24;
const MES = 30 * DIA;

const u = (
  handle: string,
  name: string,
  bio: string,
  location: string,
  avatar: User['avatar'],
  baseFollowers: number,
  baseHelpful: number,
  role: User['role'] = 'utilizador',
): User => ({
  id: handle,
  handle,
  name,
  bio,
  location,
  avatar,
  baseFollowers,
  baseHelpful,
  role,
  email: `${handle}@exemplo.ao`,
  emailPrefs: { conversa: true, reacoes: false, resumo: true },
});

const users: User[] = [
  u('joao.s', 'João Sebastião', 'Estudante de engenharia informática', 'Luanda', 1, 34, 2),
  u('nelson.dev', 'Nelson Mateus', 'Backend .NET', 'Luanda', 1, 1245, 30),
  u('ana.kiala', 'Ana Kiala', 'Estudo medicina e coleciono canetas', 'Benguela', 2, 312, 8),
  u('edson.k', 'Edson Kapita', 'Jogos competitivos e cabos arrumados', 'Luanda', 3, 2108, 44),
  u('mira', 'Mira Domingos', 'Designer de produto', 'Luanda', 4, 874, 19),
  u('paulo.m', 'Paulo Muteka', 'Trabalho remoto a partir do Huambo', 'Huambo', 1, 96, 5),
  u('kiluanji', 'Kiluanji Neto', 'Produtor musical', 'Luanda', 2, 640, 12),
  u('dev.lunda', 'Sílvio Txipema', 'Programação móvel', 'Lunda-Sul', 3, 58, 3),
  u('nzinga.ui', 'Nzinga Alberto', 'Interface e ilustração', 'Huíla', 4, 203, 6),
  u('tchissola', 'Tchissola Dala', 'Podcast e vídeo', 'Luanda', 2, 415, 9),
  u('beto.lan', 'Alberto Lando', 'Redes e servidores em casa', 'Cabinda', 3, 187, 21),
  u('weza', 'Weza Cardoso', 'A preparar o exame da Ordem', 'Benguela', 4, 41, 1),
  u('equipa', 'Equipa setups.ao', 'Curadoria do catálogo', 'Luanda', 1, 0, 0, 'admin'),
];

const p = (
  id: string,
  name: string,
  brand: string,
  category: Categoria,
  status: Product['status'] = 'confirmado',
  horas = 400 * DIA,
): Product => ({ id, name, brand, category, status, createdAt: ha(horas) });

const products: Product[] = [
  p('lg27', 'LG 27GL850 27" IPS', 'LG', 'Monitor'),
  p('lg27uhd', 'LG 27UL500 27" 4K', 'LG', 'Monitor'),
  p('lg22', 'LG 22MK430 22"', 'LG', 'Monitor'),
  p('samsung24', 'Samsung F24T35 24"', 'Samsung', 'Monitor'),
  p('lg34', 'LG 34WP500 34" ultrawide', 'LG', 'Monitor'),
  p('torre5', 'Torre Ryzen 5 / RTX 3060', 'Montagem própria', 'Computador'),
  p('torre7', 'Torre Ryzen 7 / RTX 4070', 'Montagem própria', 'Computador'),
  p('t480', 'ThinkPad T480', 'Lenovo', 'Computador'),
  p('mba', 'MacBook Air M1', 'Apple', 'Computador'),
  p('mini', 'Mac mini M2', 'Apple', 'Computador'),
  p('optiplex', 'OptiPlex 7050 Micro', 'Dell', 'Computador'),
  p('ups1500', 'UPS 1500VA', 'APC', 'Energia'),
  p('ups650', 'UPS 650VA', 'APC', 'Energia'),
  p('estab', 'Estabilizador 1000VA', 'Sem marca', 'Energia'),
  p('inversor', 'Inversor 1kW com bateria', 'Must', 'Energia'),
  p('k2', 'Keychron K2', 'Keychron', 'Periféricos'),
  p('mxm', 'MX Master 3S', 'Logitech', 'Periféricos'),
  p('g203', 'Logitech G203', 'Logitech', 'Periféricos'),
  p('mk270', 'Conjunto Logitech MK270', 'Logitech', 'Periféricos'),
  p('intuos', 'Wacom Intuos M', 'Wacom', 'Periféricos'),
  p('c920', 'Webcam Logitech C920', 'Logitech', 'Periféricos'),
  p('mesa-med', 'Secretária em madeira por medida', 'Sem marca', 'Mobiliário'),
  p('mesa-elev', 'Mesa elevatória 140 cm', 'Sem marca', 'Mobiliário'),
  p('cad-ergo', 'Cadeira ergonómica', 'Sem marca', 'Mobiliário'),
  p('cad-gam', 'Cadeira gaming', 'Sem marca', 'Mobiliário'),
  p('cad-esc', 'Cadeira de escritório', 'Sem marca', 'Mobiliário'),
  p('hd560', 'Sennheiser HD 560S', 'Sennheiser', 'Áudio'),
  p('cloud2', 'HyperX Cloud II', 'HyperX', 'Áudio'),
  p('krk5', 'Monitores KRK Rokit 5', 'KRK', 'Áudio'),
  p('scarlett', 'Focusrite Scarlett 2i2', 'Focusrite', 'Áudio'),
  p('sm58', 'Shure SM58', 'Shure', 'Áudio'),
  p('router', 'Router 4G', 'Huawei', 'Rede'),
  p('switch8', 'Switch 8 portas', 'TP-Link', 'Rede'),
  p('candeeiro', 'Candeeiro LED de mesa', 'Sem marca', 'Outro'),
  p('hub', 'Hub USB-C', 'Baseus', 'Outro'),
  p('suporte', 'Suporte de monitor', 'Sem marca', 'Outro'),
  // Pendentes: entradas em texto livre por confirmar, algumas duplicadas.
  p('pend1', 'monitor lg 27 ips', '', 'Monitor', 'pendente', 2 * DIA),
  p('pend2', 'Think pad T480', 'Lenovo', 'Computador', 'pendente', 3 * DIA),
  p('pend3', 'apc ups 1500va', '', 'Energia', 'pendente', 5 * DIA),
  p('pend4', 'Keychron K2 v2', 'Keychron', 'Periféricos', 'pendente', 6 * DIA),
  p('pend5', 'Mesa de paletes', '', 'Mobiliário', 'pendente', 8 * DIA),
  p('pend6', 'Coluna JBL Go 3', 'JBL', 'Áudio', 'pendente', 9 * DIA),
  p('pend7', 'logitech g203 preto', '', 'Outro', 'pendente', 11 * DIA),
];

const s = (id: string, name: string): Store => ({ id, name });
const stores: Store[] = [
  s('kina', 'Loja no Kinaxixi'),
  s('tala', 'Loja em Talatona'),
  s('imp', 'ImportaJá (serviço)'),
  s('viana', 'Marcenaria em Viana'),
  s('market', 'Marketplace'),
  s('beng', 'Loja no centro de Benguela'),
  s('huam', 'Informática do Planalto'),
  s('lub', 'Marcenaria no Lubango'),
  s('cab', 'Loja em Cabinda'),
];

// ── Construção compacta de peças e versões ────────────────────────────────
interface Peca {
  prod: string;
  short: string;
  aq: Acquisition;
  pin?: [number, number];
}
interface Passo {
  h: number;
  title?: string;
  change: string;
  mais: Peca[];
  menos?: string[];
}
interface Def {
  user: string;
  nicho: Nicho;
  location: string;
  description: string;
  tags: string[];
  scenes: number[];
  base: [number, number, number];
  passos: Passo[];
}

const aoa = (
  origin: Origem,
  storeId: string | undefined,
  date: string,
  valor: number,
  condition = 'Novo',
): Acquisition => ({
  origin,
  storeId,
  date,
  condition,
  amount: valor,
  currency: 'AOA',
  rate: 1,
  priceAoa: valor,
  freight: 0,
  taxes: 0,
});
const imp = (
  origin: Origem,
  storeId: string | undefined,
  date: string,
  amount: number,
  currency: 'USD' | 'EUR',
  rate: number,
  freight: number,
  taxes: number,
): Acquisition => ({
  origin,
  storeId,
  date,
  condition: 'Novo',
  amount,
  currency,
  rate,
  priceAoa: Math.round(amount * rate),
  freight,
  taxes,
});
const pc = (prod: string, short: string, aq: Acquisition, pin?: [number, number]): Peca => ({
  prod,
  short,
  aq,
  pin,
});

const prodMap = new Map(products.map((x) => [x.id, x]));

/** Cada versão sai completa e independente; a lista de passos é só uma forma curta de escrever os exemplos. */
function construir(d: Def): SetupVersion[] {
  let atuais: Peca[] = [];
  let titulo = '';
  return d.passos.map((passo, i) => {
    titulo = passo.title ?? titulo;
    atuais = [...passo.mais, ...atuais.filter((x) => !passo.menos?.includes(x.prod))];
    const id = `${d.user}-v${i + 1}`;
    const ultima = i === d.passos.length - 1;
    const k = ultima ? 1 : 0.35 + 0.12 * i;
    const scenes = ultima ? d.scenes : d.scenes.slice(0, Math.max(1, d.scenes.length - 2));
    const photos: Photo[] = scenes.map((scene, j) => ({ id: `${id}-f${j + 1}`, scene }));
    const items: Item[] = atuais.map((x, j) => {
      const pin: Pin | undefined = x.pin && { photoId: photos[0].id, x: x.pin[0], y: x.pin[1] };
      return {
        id: `${id}-p${j + 1}`,
        productId: x.prod,
        short: x.short,
        category: prodMap.get(x.prod)!.category,
        acquisition: { ...x.aq },
        pin,
      };
    });
    return {
      id,
      userId: d.user,
      n: i + 1,
      title: titulo,
      change: passo.change,
      description: d.description,
      nicho: d.nicho,
      location: d.location,
      tags: d.tags,
      createdAt: ha(passo.h),
      items,
      photos,
      base: {
        gosto: Math.round(d.base[0] * k),
        inspirador: Math.round(d.base[1] * k),
        guardados: Math.round(d.base[2] * k),
      },
    };
  });
}

const defs: Def[] = [
  {
    user: 'nelson.dev',
    nicho: 'Programação',
    location: 'Talatona, Luanda',
    scenes: [0, 6, 7, 8, 9],
    base: [45, 19, 85],
    description:
      'Três anos a montar isto peça a peça, entre quebras de energia e um câmbio que muda todas as semanas.',
    tags: ['dotnet', 'home office', 'energia'],
    passos: [
      {
        h: 45 * MES,
        title: 'Estação dev Talatona',
        change: 'O começo',
        mais: [
          pc(
            't480',
            'Portátil',
            aoa('Segunda mão', 'market', '2023-03', 168_000, 'Usado, bom'),
            [42, 46],
          ),
          pc('mk270', 'Teclado', aoa('Loja em Luanda', 'kina', '2023-03', 14_000)),
          pc('cad-esc', 'Cadeira', aoa('Loja em Luanda', 'tala', '2023-03', 28_000)),
        ],
      },
      {
        h: 38 * MES,
        change: 'Primeiro monitor',
        mais: [
          pc('lg22', 'Monitor', aoa('Loja em Luanda', 'kina', '2023-10', 96_000), [42, 34]),
          pc(
            'mesa-med',
            'Secretária',
            aoa('Feito por medida', 'viana', '2023-10', 62_000),
            [60, 78],
          ),
          pc('candeeiro', 'Candeeiro', aoa('Loja em Luanda', 'kina', '2023-10', 6_820)),
        ],
      },
      {
        h: 30 * MES,
        change: 'Energia estável',
        menos: ['t480'],
        mais: [
          pc('torre5', 'Torre', aoa('Loja em Luanda', 'kina', '2024-06', 398_000), [8, 48]),
          pc('ups1500', 'UPS', aoa('Loja em Luanda', 'tala', '2024-06', 78_000), [78, 64]),
          pc('estab', 'Estabilizador', aoa('Loja em Luanda', 'tala', '2024-06', 14_000)),
        ],
      },
      {
        h: 2,
        change: 'Monitor maior, cadeira nova',
        menos: ['lg22', 'cad-esc', 'mk270'],
        mais: [
          pc(
            'lg27',
            'Monitor',
            imp('Serviço de importação', 'imp', '2026-08', 195, 'USD', 912, 12_000, 6_000),
            [40, 32],
          ),
          pc('cad-ergo', 'Cadeira', aoa('Segunda mão', 'market', '2026-11', 24_000, 'Usado, bom')),
          pc(
            'k2',
            'Teclado',
            imp('Serviço de importação', 'imp', '2026-08', 28, 'USD', 905, 3_000, 0),
          ),
          pc('g203', 'Rato', aoa('Loja em Luanda', 'kina', '2025-02', 12_000)),
          pc('cloud2', 'Headset', aoa('Loja em Luanda', 'tala', '2025-02', 15_500)),
          pc('hub', 'Hub', imp('Importei', undefined, '2025-05', 8, 'USD', 900, 800, 0)),
        ],
      },
    ],
  },
  {
    user: 'edson.k',
    nicho: 'Gaming',
    location: 'Kilamba, Luanda',
    scenes: [1, 6, 8, 9],
    base: [70, 31, 112],
    description:
      'Dois monitores, um na vertical para o chat. O inversor segura uma partida inteira quando a luz vai.',
    tags: ['fps', 'cabos', 'energia'],
    passos: [
      {
        h: 30 * MES,
        title: 'Gaming com 2 monitores',
        change: 'A primeira torre',
        mais: [
          pc('torre5', 'Torre', aoa('Loja em Luanda', 'kina', '2024-06', 405_000), [8, 48]),
          pc(
            'samsung24',
            'Monitor 24"',
            aoa('Loja em Luanda', 'kina', '2024-06', 88_000),
            [64, 30],
          ),
          pc('mk270', 'Teclado', aoa('Loja em Luanda', 'kina', '2024-06', 13_500)),
        ],
      },
      {
        h: 24 * MES,
        change: 'Cadeira e headset',
        mais: [
          pc('cad-gam', 'Cadeira', aoa('Loja em Luanda', 'tala', '2024-12', 68_000)),
          pc('cloud2', 'Headset', aoa('Loja em Luanda', 'tala', '2024-12', 16_000)),
        ],
      },
      {
        h: 14 * MES,
        change: 'Torre nova',
        menos: ['torre5'],
        mais: [
          pc(
            'torre7',
            'Torre',
            imp('Importei', undefined, '2025-10', 560, 'USD', 908, 38_000, 22_000),
            [8, 48],
          ),
        ],
      },
      {
        h: 7 * MES,
        change: 'Adeus, quebras de energia',
        mais: [
          pc('inversor', 'Inversor', aoa('Loja em Luanda', 'tala', '2026-05', 142_000), [78, 64]),
        ],
      },
      {
        h: 26,
        change: 'Segundo monitor vertical',
        menos: ['mk270'],
        mais: [
          pc(
            'lg27',
            'Monitor 27"',
            imp('Importei', undefined, '2026-11', 188, 'USD', 911, 14_000, 5_000),
            [30, 34],
          ),
          pc('k2', 'Teclado', imp('Importei', undefined, '2026-11', 30, 'USD', 911, 2_500, 0)),
          pc('g203', 'Rato', aoa('Loja em Luanda', 'kina', '2025-01', 12_500)),
        ],
      },
    ],
  },
  {
    user: 'mira',
    nicho: 'Design',
    location: 'Talatona, Luanda',
    scenes: [2, 7, 8],
    base: [23, 12, 61],
    description: 'Mesa elevatória, muita luz natural e uma mesa digitalizadora sempre à mão.',
    tags: ['ui', 'ilustração'],
    passos: [
      {
        h: 20 * MES,
        title: 'Mesa de designer',
        change: 'Portátil e mesa digitalizadora',
        mais: [
          pc(
            'mba',
            'Portátil',
            imp('Importei', undefined, '2025-04', 610, 'USD', 902, 18_000, 9_000),
            [12, 50],
          ),
          pc(
            'intuos',
            'Intuos',
            imp('Importei', undefined, '2025-04', 92, 'USD', 902, 4_000, 0),
            [66, 66],
          ),
          pc('cad-esc', 'Cadeira', aoa('Loja em Luanda', 'tala', '2025-04', 31_000)),
        ],
      },
      {
        h: 9 * MES,
        change: 'Cor a sério',
        mais: [
          pc(
            'lg27uhd',
            'Monitor 4K',
            imp('Serviço de importação', 'imp', '2026-03', 228, 'USD', 910, 13_000, 7_000),
            [50, 30],
          ),
        ],
      },
      {
        h: 74,
        change: 'Mesa elevatória',
        mais: [
          pc('mesa-elev', 'Mesa', aoa('Loja em Luanda', 'tala', '2026-12', 118_000), [40, 80]),
          pc(
            'mxm',
            'Rato',
            imp('Serviço de importação', 'imp', '2026-10', 79, 'USD', 911, 3_000, 0),
          ),
        ],
      },
    ],
  },
  {
    user: 'ana.kiala',
    nicho: 'Estudo',
    location: 'Benguela',
    scenes: [3, 8, 7],
    base: [29, 8, 31],
    description:
      'Um canto do quarto, um portátil recondicionado e boa luz. Não preciso de mais para estudar oito horas.',
    tags: ['baixo orçamento', 'luz'],
    passos: [
      {
        h: 11 * MES,
        title: 'Canto de estudo',
        change: 'Só o essencial',
        mais: [
          pc(
            't480',
            'ThinkPad',
            aoa('Segunda mão', 'market', '2026-01', 182_000, 'Recondicionado'),
            [40, 48],
          ),
          pc('candeeiro', 'Candeeiro', aoa('Outra província', 'beng', '2026-01', 7_500), [72, 34]),
        ],
      },
      {
        h: 5 * DIA,
        change: 'Uma mesa decente',
        mais: [
          pc(
            'mesa-med',
            'Secretária',
            aoa('Feito por medida', undefined, '2026-11', 74_000),
            [20, 80],
          ),
          pc('cad-esc', 'Cadeira', aoa('Outra província', 'beng', '2026-11', 32_000)),
          pc('mk270', 'Teclado', aoa('Outra província', 'beng', '2026-11', 15_000)),
          pc('ups650', 'UPS', aoa('Outra província', 'beng', '2026-11', 41_000)),
        ],
      },
    ],
  },
  {
    user: 'paulo.m',
    nicho: 'Programação',
    location: 'Huambo',
    scenes: [4, 8],
    base: [14, 3, 18],
    description: 'Minimal de propósito: menos coisas para ligar ao UPS.',
    tags: ['remoto', 'minimal'],
    passos: [
      {
        h: 7 * DIA,
        title: 'Home office minimal',
        change: 'Primeira versão',
        mais: [
          pc(
            'mini',
            'Mac mini',
            imp('Importei', undefined, '2026-09', 395, 'USD', 911, 12_000, 6_000),
            [70, 62],
          ),
          pc('samsung24', 'Monitor', aoa('Outra província', 'huam', '2026-09', 92_000), [42, 34]),
          pc('mk270', 'Teclado', aoa('Outra província', 'huam', '2026-09', 14_500)),
          pc('ups650', 'UPS', aoa('Outra província', 'huam', '2026-09', 39_000)),
          pc('cad-esc', 'Cadeira', aoa('Presente', undefined, '2026-09', 0)),
        ],
      },
    ],
  },
  {
    user: 'kiluanji',
    nicho: 'Áudio e conteúdo',
    location: 'Maianga, Luanda',
    scenes: [5, 6, 9],
    base: [31, 10, 44],
    description: 'Produzo kizomba e afro-house aqui. O tratamento acústico é espuma e cobertores.',
    tags: ['produção', 'estúdio'],
    passos: [
      {
        h: 16 * MES,
        title: 'Canto de produção de áudio',
        change: 'Interface e auscultadores',
        mais: [
          pc('optiplex', 'PC', aoa('Segunda mão', 'market', '2025-08', 128_000, 'Recondicionado')),
          pc(
            'scarlett',
            'Interface',
            imp('Importei', undefined, '2025-08', 159, 'EUR', 1042, 8_000, 4_000),
            [40, 66],
          ),
          pc(
            'hd560',
            'Auscultadores',
            imp('Importei', undefined, '2025-08', 142, 'EUR', 1042, 5_000, 0),
          ),
        ],
      },
      {
        h: 4 * DIA,
        change: 'Monitores de estúdio',
        mais: [
          pc(
            'krk5',
            'KRK',
            imp('Serviço de importação', 'imp', '2026-12', 270, 'EUR', 1056, 24_000, 11_000),
            [14, 42],
          ),
          pc('samsung24', 'Monitor', aoa('Loja em Luanda', 'kina', '2026-12', 94_000), [42, 30]),
        ],
      },
    ],
  },
  {
    user: 'dev.lunda',
    nicho: 'Programação',
    location: 'Saurimo',
    scenes: [3, 7],
    base: [8, 2, 11],
    description: 'Aqui tudo demora mais a chegar, por isso escolhi peças que aguentam.',
    tags: ['android', 'portátil'],
    passos: [
      {
        h: 9 * DIA,
        title: 'Posto móvel em Saurimo',
        change: 'Primeira versão',
        mais: [
          pc(
            't480',
            'ThinkPad',
            aoa('Marketplace', 'market', '2026-06', 190_000, 'Usado, bom'),
            [40, 48],
          ),
          pc('inversor', 'Inversor', aoa('Loja em Luanda', 'tala', '2026-06', 155_000)),
          pc('router', 'Router', aoa('Outra província', undefined, '2026-06', 24_000)),
        ],
      },
    ],
  },
  {
    user: 'nzinga.ui',
    nicho: 'Design',
    location: 'Lubango',
    scenes: [2, 8],
    base: [19, 11, 27],
    description: 'A secretária foi feita no Lubango, com madeira daqui.',
    tags: ['ilustração', 'madeira'],
    passos: [
      {
        h: 12 * DIA,
        title: 'Atelier no Lubango',
        change: 'Primeira versão',
        mais: [
          pc(
            'mba',
            'Portátil',
            imp('Serviço de importação', 'imp', '2026-07', 640, 'USD', 910, 16_000, 9_000),
            [12, 50],
          ),
          pc(
            'lg27',
            'Monitor',
            imp('Serviço de importação', 'imp', '2026-07', 199, 'USD', 910, 15_000, 8_000),
            [50, 30],
          ),
          pc('mesa-med', 'Secretária', aoa('Feito por medida', 'lub', '2026-05', 88_000), [40, 80]),
        ],
      },
    ],
  },
  {
    user: 'tchissola',
    nicho: 'Áudio e conteúdo',
    location: 'Ingombota, Luanda',
    scenes: [5, 7],
    base: [26, 9, 38],
    description:
      'Gravo o podcast e edito no mesmo sítio. A luz é um candeeiro de mesa virado para a parede.',
    tags: ['podcast', 'vídeo'],
    passos: [
      {
        h: 15 * DIA,
        title: 'Estúdio de podcast na sala',
        change: 'Primeira versão',
        mais: [
          pc(
            'mini',
            'Mac mini',
            imp('Importei', undefined, '2026-08', 410, 'USD', 912, 12_000, 8_000),
          ),
          pc('sm58', 'Microfone', aoa('Loja em Luanda', 'kina', '2026-08', 98_000), [40, 66]),
          pc('c920', 'Webcam', aoa('Loja em Luanda', 'kina', '2026-08', 46_000)),
          pc('samsung24', 'Monitor', aoa('Loja em Luanda', 'kina', '2026-08', 91_000), [42, 30]),
        ],
      },
    ],
  },
  {
    user: 'beto.lan',
    nicho: 'Programação',
    location: 'Cabinda',
    scenes: [0, 9],
    base: [22, 7, 35],
    description: 'Servidor em casa, rede por cabo e um inversor para não perder nada.',
    tags: ['homelab', 'rede'],
    passos: [
      {
        h: 10 * MES,
        title: 'Homelab em Cabinda',
        change: 'Primeiro servidor',
        mais: [
          pc(
            'optiplex',
            'Servidor',
            aoa('Outra província', 'cab', '2026-02', 135_000, 'Recondicionado'),
            [8, 48],
          ),
          pc('switch8', 'Switch', aoa('Outra província', 'cab', '2026-02', 22_000)),
        ],
      },
      {
        h: 18 * DIA,
        change: 'Ultrawide para os terminais',
        mais: [
          pc(
            'lg34',
            'Ultrawide',
            imp('Importei', undefined, '2026-11', 285, 'USD', 911, 26_000, 12_000),
            [40, 32],
          ),
          pc('inversor', 'Inversor', aoa('Outra província', 'cab', '2026-11', 151_000), [78, 64]),
        ],
      },
    ],
  },
  {
    user: 'weza',
    nicho: 'Estudo',
    location: '',
    scenes: [4, 8],
    base: [6, 2, 9],
    description: 'Tudo comprado em segunda mão, menos a cadeira.',
    tags: ['baixo orçamento'],
    passos: [
      {
        h: 24 * DIA,
        title: 'Mesa para o exame da Ordem',
        change: 'Primeira versão',
        mais: [
          pc(
            'optiplex',
            'PC',
            aoa('Segunda mão', 'market', '2026-10', 98_000, 'Usado, bom'),
            [70, 62],
          ),
          pc(
            'lg22',
            'Monitor',
            aoa('Segunda mão', 'market', '2026-10', 48_000, 'Usado, bom'),
            [42, 34],
          ),
          pc('cad-esc', 'Cadeira', aoa('Outra província', 'beng', '2026-10', 29_000)),
        ],
      },
    ],
  },
  {
    user: 'joao.s',
    nicho: 'Estudo',
    location: 'Viana, Luanda',
    scenes: [3, 8],
    base: [4, 1, 3],
    description: 'Começou como mesa de estudo. Agora também é onde programo.',
    tags: ['estudo', 'primeiro setup'],
    passos: [
      {
        h: 8 * MES,
        title: 'Mesa do quarto',
        change: 'O começo',
        mais: [
          pc(
            't480',
            'ThinkPad',
            aoa('Segunda mão', 'market', '2026-04', 175_000, 'Usado, bom'),
            [40, 48],
          ),
          pc('mk270', 'Teclado', aoa('Loja em Luanda', 'kina', '2026-04', 14_000)),
        ],
      },
      {
        h: 32 * DIA,
        change: 'Luz e UPS',
        mais: [
          pc('ups650', 'UPS', aoa('Loja em Luanda', 'kina', '2026-11', 38_000)),
          pc('candeeiro', 'Candeeiro', aoa('Loja em Luanda', 'kina', '2026-11', 7_000), [72, 34]),
        ],
      },
    ],
  },
];

const versions = defs.flatMap(construir);
const itemDe = (versao: string, prod: string) =>
  versions.find((v) => v.id === versao)?.items.find((i) => i.productId === prod);

let cn = 0;
const c = (
  versionId: string,
  userId: string,
  h: number,
  body: string,
  o: Partial<Comment> = {},
): Comment => ({
  id: `c${++cn}`,
  versionId,
  userId,
  body,
  createdAt: ha(h),
  likes: [],
  baseLikes: 0,
  followers: [],
  baseFollowers: 0,
  ...o,
});
const sobre = (versao: string, prod: string) => itemDe(versao, prod)?.id;

const comments: Comment[] = [
  c('nelson.dev-v4', 'edson.k', 2, 'Esse UPS aguenta quanto tempo quando a luz vai?', {
    id: 'q1',
    itemId: sobre('nelson.dev-v4', 'ups1500'),
    baseLikes: 4,
    baseFollowers: 7,
    helpfulReplyId: 'q1r1',
  }),
  c(
    'nelson.dev-v4',
    'nelson.dev',
    1,
    'Uns 40 minutos com tudo ligado. @edson.k, se for só o PC passa de 1h.',
    { id: 'q1r1', parentId: 'q1', baseLikes: 23 },
  ),
  c(
    'nelson.dev-v4',
    'beto.lan',
    0.8,
    'Troquei a bateria do meu ao fim de dois anos, conta com isso.',
    { parentId: 'q1', baseLikes: 5 },
  ),
  c(
    'nelson.dev-v4',
    'ana.kiala',
    0.7,
    'Quanto tempo demorou a chegar o monitor pelo serviço de importação?',
    { id: 'q2', itemId: sobre('nelson.dev-v4', 'lg27'), baseLikes: 2, baseFollowers: 5 },
  ),
  c('nelson.dev-v4', 'mira', 0.5, 'O meu veio em três semanas, mas isso foi em março.', {
    parentId: 'q2',
    baseLikes: 1,
  }),
  c('nelson.dev-v4', 'joao.s', 1.5, 'A cadeira em segunda mão veio com que marcas de uso?', {
    id: 'q3',
    itemId: sobre('nelson.dev-v4', 'cad-ergo'),
    baseFollowers: 1,
  }),
  c(
    'nelson.dev-v4',
    'nelson.dev',
    1.2,
    'Só o apoio de braço riscado. O mecanismo está como novo.',
    { id: 'q3r1', parentId: 'q3', baseLikes: 2 },
  ),
  c('nelson.dev-v3', 'paulo.m', 29 * MES, 'O estabilizador faz falta se já tens UPS?', {
    itemId: sobre('nelson.dev-v3', 'estab'),
    baseLikes: 1,
    baseFollowers: 2,
  }),
  c('edson.k-v5', 'weza', 20, 'Que UPS ou inversor aguenta 4 h sem luz num PC de jogos?', {
    id: 'q4',
    itemId: sobre('edson.k-v5', 'inversor'),
    baseLikes: 9,
    baseFollowers: 14,
  }),
  c(
    'edson.k-v5',
    'edson.k',
    18,
    'Este faz quase 3 h a jogar. Para 4 h precisas de uma segunda bateria.',
    { parentId: 'q4', baseLikes: 11 },
  ),
  c(
    'edson.k-v5',
    'beto.lan',
    16,
    'Faz a conta aos watts primeiro. 400 W durante 4 h são 1,6 kWh.',
    { parentId: 'q4', baseLikes: 17 },
  ),
  c('edson.k-v5', 'tchissola', 12, 'Como escondeste os cabos do monitor vertical?', {
    id: 'q9',
    baseLikes: 3,
    baseFollowers: 4,
  }),
  c('mira-v3', 'nzinga.ui', 50, 'Vale a pena importar o monitor 4K pelo serviço ou comprar cá?', {
    id: 'q5',
    itemId: sobre('mira-v3', 'lg27uhd'),
    baseLikes: 6,
    baseFollowers: 8,
  }),
  c('mira-v3', 'mira', 48, 'Cá pediam-me quase 300 mil. Com o serviço ficou perto de 227.', {
    parentId: 'q5',
    baseLikes: 8,
  }),
  c('ana.kiala-v2', 'paulo.m', 26, 'Marcenaria boa para secretária em Benguela, qual foi?', {
    id: 'q6',
    itemId: sobre('ana.kiala-v2', 'mesa-med'),
    baseLikes: 2,
    baseFollowers: 3,
  }),
  c('ana.kiala-v2', 'joao.s', 30, 'O ThinkPad recondicionado trouxe bateria nova?', {
    id: 'q7',
    itemId: sobre('ana.kiala-v2', 't480'),
    helpfulReplyId: 'q7r1',
  }),
  c('ana.kiala-v2', 'ana.kiala', 28, 'Trouxe, e dura umas cinco horas a ler PDF.', {
    id: 'q7r1',
    parentId: 'q7',
    baseLikes: 4,
  }),
  c('kiluanji-v2', 'tchissola', 70, 'Sentes falta de um subwoofer com os KRK de 5 polegadas?', {
    itemId: sobre('kiluanji-v2', 'krk5'),
    baseLikes: 2,
    baseFollowers: 2,
  }),
  c('joao.s-v2', 'nelson.dev', 5, 'Bom começo. Esse UPS aguenta o router também?', {
    id: 'q8',
    itemId: sobre('joao.s-v2', 'ups650'),
    baseLikes: 1,
  }),
  c('beto.lan-v2', 'dev.lunda', 90, 'O switch aquece muito ligado o dia todo?', {
    itemId: sobre('beto.lan-v2', 'switch8'),
    baseFollowers: 1,
  }),
];

// Alguns itens usam produtos pendentes, para a fusão ter efeito visível.
const trocar = (versao: string, de: string, para: string) => {
  const it = itemDe(versao, de);
  if (it) it.productId = para;
};
trocar('nzinga.ui-v1', 'lg27', 'pend1');
trocar('dev.lunda-v1', 't480', 'pend2');
trocar('nelson.dev-v3', 'ups1500', 'pend3');
trocar('edson.k-v5', 'g203', 'pend7');
trocar('edson.k-v5', 'k2', 'pend4');

const f = (from: string, to: string, h = 1) => ({ from, to, lastSeenAt: ha(h) });

const inicial: State = {
  users,
  products,
  stores,
  versions,
  comments,
  reactions: [
    { versionId: 'nelson.dev-v4', userId: 'mira', type: 'inspirador' },
    { versionId: 'nelson.dev-v4', userId: 'edson.k', type: 'inspirador' },
    { versionId: 'nelson.dev-v4', userId: 'mira', type: 'gosto' },
    { versionId: 'nelson.dev-v4', userId: 'edson.k', type: 'gosto' },
    { versionId: 'nelson.dev-v4', userId: 'ana.kiala', type: 'gosto' },
    { versionId: 'edson.k-v5', userId: 'mira', type: 'gosto' },
    { versionId: 'edson.k-v5', userId: 'nelson.dev', type: 'inspirador' },
    { versionId: 'mira-v3', userId: 'ana.kiala', type: 'gosto' },
    { versionId: 'mira-v3', userId: 'nelson.dev', type: 'inspirador' },
    { versionId: 'ana.kiala-v2', userId: 'nelson.dev', type: 'gosto' },
    { versionId: 'ana.kiala-v2', userId: 'mira', type: 'inspirador' },
    { versionId: 'kiluanji-v2', userId: 'edson.k', type: 'gosto' },
    { versionId: 'joao.s-v2', userId: 'nelson.dev', type: 'gosto' },
    { versionId: 'nzinga.ui-v1', userId: 'mira', type: 'gosto' },
    { versionId: 'tchissola-v1', userId: 'kiluanji', type: 'inspirador' },
    { versionId: 'beto.lan-v2', userId: 'nelson.dev', type: 'gosto' },
    { versionId: 'paulo.m-v1', userId: 'nelson.dev', type: 'gosto' },
  ],
  bookmarks: [
    { versionId: 'nelson.dev-v3', userId: 'joao.s' },
    { versionId: 'ana.kiala-v2', userId: 'joao.s' },
    { versionId: 'beto.lan-v2', userId: 'joao.s' },
  ],
  collections: [
    {
      id: 'col1',
      userId: 'joao.s',
      name: 'Ideias para a v3',
      versionIds: ['nelson.dev-v3', 'ana.kiala-v2'],
    },
    { id: 'col2', userId: 'joao.s', name: 'Energia sem quebras', versionIds: ['beto.lan-v2'] },
  ],
  follows: [
    f('joao.s', 'nelson.dev', 20 * DIA),
    f('joao.s', 'edson.k', 20 * DIA),
    f('joao.s', 'mira', 20 * DIA),
    f('joao.s', 'ana.kiala'),
    f('joao.s', 'kiluanji'),
    f('nelson.dev', 'joao.s'),
    f('mira', 'nelson.dev'),
    f('edson.k', 'nelson.dev'),
    f('ana.kiala', 'nelson.dev'),
    f('mira', 'ana.kiala'),
    f('nelson.dev', 'mira'),
    f('nelson.dev', 'edson.k'),
  ],
  notifications: [
    {
      id: 'n1',
      userId: 'joao.s',
      actorId: 'nelson.dev',
      type: 'resposta',
      text: 'respondeu à tua pergunta sobre a cadeira',
      link: '/nelson.dev/v4',
      fragment: 'c-q3',
      createdAt: ha(1.2),
    },
    {
      id: 'n2',
      userId: 'joao.s',
      actorId: 'nelson.dev',
      type: 'versao',
      text: 'publicou a v4: monitor maior, cadeira nova',
      link: '/nelson.dev/v4',
      createdAt: ha(2),
    },
    {
      id: 'n3',
      userId: 'joao.s',
      actorId: 'nelson.dev',
      type: 'comentario',
      text: 'perguntou sobre o teu UPS',
      link: '/joao.s/v2',
      fragment: 'c-q8',
      createdAt: ha(5),
    },
    {
      id: 'n4',
      userId: 'joao.s',
      actorId: 'nelson.dev',
      type: 'reacao',
      text: 'gostou da tua v2',
      link: '/joao.s/v2',
      createdAt: ha(5.2),
      readAt: ha(4),
    },
    {
      id: 'n5',
      userId: 'joao.s',
      actorId: 'edson.k',
      type: 'versao',
      text: 'publicou a v5: segundo monitor vertical',
      link: '/edson.k/v5',
      createdAt: ha(26),
      readAt: ha(20),
    },
    {
      id: 'n6',
      userId: 'joao.s',
      actorId: 'nelson.dev',
      type: 'seguidor',
      text: 'começou a seguir-te',
      link: '/perfil/nelson.dev',
      createdAt: ha(4 * DIA),
      readAt: ha(90),
    },
  ],
  reports: [
    {
      id: 'r1',
      target: 'comentário',
      targetId: 'q9',
      label: 'Comentário de @tchissola',
      link: '/edson.k/v5',
      reason: 'Spam ou publicidade',
      details: '',
      reporterId: 'weza',
      createdAt: ha(10),
      status: 'aberta',
    },
    {
      id: 'r2',
      target: 'setup',
      targetId: 'paulo.m-v1',
      label: 'Setup de @paulo.m, v1',
      link: '/paulo.m/v1',
      reason: 'Expõe informação pessoal',
      details: 'Vê-se uma morada num envelope.',
      reporterId: 'ana.kiala',
      createdAt: ha(60),
      status: 'aberta',
    },
  ],
  audit: [{ id: 'a1', userId: 'equipa', text: 'Confirmou «Mac mini M2»', createdAt: ha(12 * DIA) }],
  drafts: {},
  meId: 'joao.s',
};

export const estadoInicial = (): State => structuredClone(inicial);
