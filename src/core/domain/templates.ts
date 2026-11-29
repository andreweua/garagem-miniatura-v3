import type { Collection, CollectionTemplate, CollectionTemplateId, FieldDefinition } from './types';

export const COLLECTION_TEMPLATES: Record<CollectionTemplateId, CollectionTemplate> = {
  diecast: {
    id: 'diecast',
    name: 'Miniaturas Automotivas',
    shortName: 'Carrinhos',
    description:
      'Catálogo completo para diecast, Hot Wheels, Matchbox, Mini GT, Maisto, Bburago e réplicas em qualquer escala.',
    iconName: 'Car',
    accentColor: '#f59e0b',
    itemSingular: 'miniatura',
    itemPlural: 'miniaturas',
    defaultCategories: [
      'Clássico',
      'Nacional',
      'Esportivo',
      'Muscle Car',
      'JDM / Importado',
      'Picape & Utilitário',
      'Viatura & Serviço',
      'Competição / F1'
    ],
    conditionOptions: [
      'Lacrado (Blister / Caixa)',
      'Mint (Solto perfeito)',
      'Ótimo estado',
      'Com marcas de uso',
      'Customizado',
      'Restaurado'
    ],
    fields: [
      {
        key: 'marca',
        label: 'Marca do Veículo',
        type: 'text',
        placeholder: 'Ex.: Porsche, Volkswagen, Ford',
        required: true,
        showInCard: true,
        filterable: true
      },
      {
        key: 'modelo',
        label: 'Modelo',
        type: 'text',
        placeholder: 'Ex.: 911 GT3 RS, Fusca 1300, Mustang Fastback',
        required: true,
        showInCard: false,
        filterable: false
      },
      {
        key: 'ano',
        label: 'Ano do Veículo',
        type: 'year',
        placeholder: 'Ex.: 1969',
        showInCard: true,
        filterable: false
      },
      {
        key: 'escala',
        label: 'Escala',
        type: 'select',
        options: ['1:64', '1:43', '1:36', '1:32', '1:24', '1:18', '1:12', 'Outra'],
        showInCard: true,
        filterable: true
      },
      {
        key: 'fabricante',
        label: 'Fabricante da Miniatura',
        type: 'select',
        options: [
          'Hot Wheels',
          'Matchbox',
          'Mini GT',
          'Majorette',
          'Maisto',
          'Bburago',
          'Welly',
          'Kinsmart',
          'GreenLight',
          'Johnny Lightning',
          'Tomica',
          'AutoArt',
          'Outro'
        ],
        showInCard: true,
        filterable: true
      },
      {
        key: 'serie',
        label: 'Série / Coleção',
        type: 'text',
        placeholder: 'Ex.: Mainline, Car Culture, Boulevard, Treasure Hunt',
        showInCard: false,
        filterable: false
      },
      {
        key: 'cor',
        label: 'Cor predominante',
        type: 'text',
        placeholder: 'Ex.: Vermelho Metálico, Azul Gulf',
        showInCard: false,
        filterable: false
      },
      {
        key: 'edicaoLimitada',
        label: 'Edição Especial / Rara',
        type: 'boolean',
        showInCard: false,
        filterable: true
      }
    ],
    aiScannerPrompt:
      'Identifique o veículo em miniatura na foto e retorne JSON com marca, modelo, ano aproximado, categoria automotiva, fabricante visível, escala provável e um resumo histórico conciso em português.'
  },
  flowers: {
    id: 'flowers',
    name: 'Flores & Plantas',
    shortName: 'Flores',
    description:
      'Catálogo botânico geral para jardins variados: rosas, suculentas, cactos, bromélias, bonsai, folhagens e flores ornamentais.',
    iconName: 'Sprout',
    accentColor: '#22c55e',
    itemSingular: 'planta',
    itemPlural: 'plantas',
    defaultCategories: [
      'Orquídeas',
      'Rosas & Arbustos',
      'Suculentas & Cactos',
      'Bromélias & Tropicais',
      'Folhagens & Samambaias',
      'Bonsai',
      'Flores de Jardim',
      'Espécies Nativas'
    ],
    conditionOptions: [
      'Em floração',
      'Com botões',
      'Saudável / Vegetativo',
      'Muda jovem',
      'Em recuperação',
      'Dormência'
    ],
    fields: [
      {
        key: 'especie',
        label: 'Espécie / Nome Científico',
        type: 'text',
        placeholder: 'Ex.: Adenium obesum, Echeveria elegans',
        required: true,
        showInCard: true,
        filterable: true
      },
      {
        key: 'genero',
        label: 'Gênero / Variedade',
        type: 'text',
        placeholder: 'Ex.: Rosa do Deserto, Bromélia, Cattleya',
        showInCard: true,
        filterable: true
      },
      {
        key: 'corFlor',
        label: 'Cor da Floração / Folhagem',
        type: 'text',
        placeholder: 'Ex.: Vermelho dobrado, Variegata',
        showInCard: true
      },
      {
        key: 'epocaFloracao',
        label: 'Época de Floração',
        type: 'select',
        options: ['Primavera', 'Verão', 'Outono', 'Inverno', 'O ano todo', 'Folhagem (sem flor)'],
        showInCard: true,
        filterable: true
      },
      {
        key: 'luminosidade',
        label: 'Luminosidade Ideal',
        type: 'select',
        options: ['Sol pleno', 'Meia-sombra', 'Sombra iluminada', 'Ambiente interno'],
        filterable: true
      },
      {
        key: 'substrato',
        label: 'Substrato / Solo',
        type: 'select',
        options: [
          'Terra vegetal adubada',
          'Substrato arenoso (cactos/suculentas)',
          'Casca de pinus + carvão',
          'Fibra de coco / esfagno',
          'Hidroponia / Água',
          'Outro'
        ],
        filterable: true
      },
      {
        key: 'rega',
        label: 'Frequência de Rega',
        type: 'text',
        placeholder: 'Ex.: 1x por semana, solo seco entre regas'
      },
      {
        key: 'adubacao',
        label: 'Adubação / Cuidados',
        type: 'text',
        placeholder: 'Ex.: Húmus de minhoca, NPK 10-10-10 mensal'
      },
      {
        key: 'perfumada',
        label: 'Possui Perfume / Fragrância',
        type: 'boolean',
        filterable: true
      },
      {
        key: 'nativa',
        label: 'Espécie Nativa / Rara',
        type: 'boolean',
        filterable: true
      }
    ],
    aiScannerPrompt:
      'Identifique esta flor ou planta ornamental pela foto e retorne JSON com nome popular, espécie científica, cor, época de floração, luminosidade ideal, substrato e dicas de cultivo em português.'
  },
  orchids: {
    id: 'orchids',
    name: 'Orquídeas',
    shortName: 'Orquídeas',
    description:
      'Orquidário especializado para catalogar gêneros, espécies, híbridos, floração, substrato e manejo.',
    iconName: 'Flower2',
    accentColor: '#d946ef',
    itemSingular: 'orquídea',
    itemPlural: 'orquídeas',
    defaultCategories: [
      'Cattleya',
      'Phalaenopsis',
      'Dendrobium',
      'Oncidium',
      'Vanda',
      'Cymbidium',
      'Laelia / Brassavola',
      'Espécie Nativa',
      'Híbrida / Outras Flores'
    ],
    conditionOptions: [
      'Em floração',
      'Com haste / botões',
      'Vegetativo (saudável)',
      'Muda / Seedling',
      'Em recuperação / UTI',
      'Dormência'
    ],
    fields: [
      {
        key: 'especie',
        label: 'Espécie / Nome Científico',
        type: 'text',
        placeholder: 'Ex.: Cattleya labiata, Phalaenopsis amabilis',
        required: true,
        showInCard: true,
        filterable: true
      },
      {
        key: 'genero',
        label: 'Gênero / Família',
        type: 'text',
        placeholder: 'Ex.: Cattleya, Vanda, Dendrobium',
        showInCard: true,
        filterable: true
      },
      {
        key: 'corFlor',
        label: 'Cor da Floração',
        type: 'text',
        placeholder: 'Ex.: Lilás com labelo púrpura, Branca Alba',
        showInCard: true,
        filterable: false
      },
      {
        key: 'epocaFloracao',
        label: 'Época de Floração',
        type: 'select',
        options: ['Primavera', 'Verão', 'Outono', 'Inverno', 'O ano todo', 'Irregular'],
        showInCard: true,
        filterable: true
      },
      {
        key: 'luminosidade',
        label: 'Luminosidade Ideal',
        type: 'select',
        options: [
          'Sombra filtrada (70%)',
          'Meia-sombra (50%)',
          'Alta claridade (30%)',
          'Sol pleno'
        ],
        showInCard: false,
        filterable: true
      },
      {
        key: 'substrato',
        label: 'Substrato / Cultivo',
        type: 'select',
        options: [
          'Casca de pinus + carvão',
          'Esfagno (musgo)',
          'Madeira / Tronquinho',
          'Vaso de barro / brita',
          'Raiz nua (Vanda)',
          'Cachepô de madeira',
          'Terra vegetal'
        ],
        showInCard: false,
        filterable: true
      },
      {
        key: 'rega',
        label: 'Frequência de Rega',
        type: 'text',
        placeholder: 'Ex.: 2x por semana, diária no verão',
        showInCard: false
      },
      {
        key: 'adubacao',
        label: 'Adubação / Cuidados',
        type: 'text',
        placeholder: 'Ex.: NPK 20-20-20 quinzenal, osmocote',
        showInCard: false
      },
      {
        key: 'perfumada',
        label: 'Possui Perfume / Fragrância',
        type: 'boolean',
        filterable: true
      },
      {
        key: 'nativa',
        label: 'Espécie Nativa / Rara',
        type: 'boolean',
        filterable: true
      }
    ],
    aiScannerPrompt:
      'Identifique o gênero, espécie ou híbrido provável desta orquídea ou flor na foto e retorne JSON com espécie, gênero, cor da floração, época de floração, luminosidade ideal, substrato recomendado e cuidados botânicos em português.'
  },
  'action-figures': {
    id: 'action-figures',
    name: 'Action Figures & Funko',
    shortName: 'Figures',
    description: 'Organize estátuas, Funko Pop, Hot Toys, Bandai, NECA e colecionáveis geek.',
    iconName: 'Sparkles',
    accentColor: '#8b5cf6',
    itemSingular: 'figura',
    itemPlural: 'figuras',
    defaultCategories: ['Anime / Mangá', 'Cinema & TV', 'Games', 'Quadrinhos', 'Música', 'Esportes'],
    conditionOptions: ['Lacrado na caixa', 'Exposto (com caixa)', 'Solto (sem caixa)', 'Customizado'],
    fields: [
      { key: 'franquia', label: 'Franquia / Obra', type: 'text', placeholder: 'Ex.: Star Wars, Dragon Ball', required: true, showInCard: true, filterable: true },
      { key: 'fabricante', label: 'Fabricante', type: 'text', placeholder: 'Ex.: Funko, Bandai, Iron Studios', showInCard: true, filterable: true },
      { key: 'numeroLinha', label: 'Número / Linha', type: 'text', placeholder: 'Ex.: #420, S.H.Figuarts', showInCard: true },
      { key: 'escalaAltura', label: 'Altura / Escala', type: 'text', placeholder: 'Ex.: 10 cm, 1:6', showInCard: false },
      { key: 'exclusivo', label: 'Edição Exclusiva / Chase', type: 'boolean', filterable: true }
    ],
    aiScannerPrompt:
      'Identifique o personagem, franquia, fabricante e linha desta action figure ou colecionável em português.'
  },
  coins: {
    id: 'coins',
    name: 'Moedas & Cédulas',
    shortName: 'Numismática',
    description: 'Controle moedas nacionais, internacionais, comemorativas e cédulas históricas.',
    iconName: 'Coins',
    accentColor: '#10b981',
    itemSingular: 'peça',
    itemPlural: 'peças',
    defaultCategories: ['Brasil Imperial', 'Brasil República', 'Plano Real', 'Comemorativas', 'Estrangeiras', 'Cédulas'],
    conditionOptions: ['Flor de Cunho (FC)', 'Soberba (SOB)', 'Muito Bem Conservada (MBC)', 'Bem Conservada (BC)', 'Regular (R)'],
    fields: [
      { key: 'pais', label: 'País de Origem', type: 'text', placeholder: 'Ex.: Brasil, EUA, Portugal', required: true, showInCard: true, filterable: true },
      { key: 'valorFacial', label: 'Valor Facial', type: 'text', placeholder: 'Ex.: 1 Real, 500 Réis', required: true, showInCard: true },
      { key: 'ano', label: 'Ano de Cunhagem', type: 'year', placeholder: 'Ex.: 1998', showInCard: true },
      { key: 'material', label: 'Material', type: 'select', options: ['Prata', 'Ouro', 'Cobre', 'Bronze', 'Aço Inox', 'Cuproníquel', 'Bimetálica', 'Papel / Polímero'], showInCard: false, filterable: true },
      { key: 'catalogoRef', label: 'Código de Catálogo', type: 'text', placeholder: 'Ex.: KM# 652, Bentes 104' }
    ],
    aiScannerPrompt:
      'Identifique o país, valor facial, ano, metal e contexto histórico desta moeda ou cédula em português.'
  },
  vinyl: {
    id: 'vinyl',
    name: 'Discos de Vinil & CDs',
    shortName: 'Música',
    description: 'Catalogação de LPs, compactos, CDs raros e edições prensadas especiais.',
    iconName: 'Disc3',
    accentColor: '#ec4899',
    itemSingular: 'disco',
    itemPlural: 'discos',
    defaultCategories: ['Rock', 'MPB / Bossa', 'Jazz & Blues', 'Clássica', 'Pop / Eletrônica', 'Trilha Sonora'],
    conditionOptions: ['Lacrado (Mint)', 'Near Mint (NM)', 'Very Good+ (VG+)', 'Very Good (VG)', 'Good (G)'],
    fields: [
      { key: 'artista', label: 'Artista / Banda', type: 'text', placeholder: 'Ex.: Pink Floyd, Legião Urbana', required: true, showInCard: true, filterable: true },
      { key: 'ano', label: 'Ano da Prensagem', type: 'year', placeholder: 'Ex.: 1973', showInCard: true },
      { key: 'gravadora', label: 'Gravadora / Selo', type: 'text', placeholder: 'Ex.: EMI, Harvest, Som Livre', showInCard: false },
      { key: 'formato', label: 'Formato', type: 'select', options: ['LP 12" (33 RPM)', 'Compacto 7" (45 RPM)', 'LP Duplo', 'CD', 'K7'], showInCard: true, filterable: true },
      { key: 'colorido', label: 'Vinil Colorido / Especial', type: 'boolean', filterable: true }
    ],
    aiScannerPrompt:
      'Identifique o artista, álbum, ano, gravadora e curiosidades musicais deste disco em português.'
  },
  books: {
    id: 'books',
    name: 'Livros, HQs & Mangás',
    shortName: 'Biblioteca',
    description: 'Controle sua estante de livros, quadrinhos, edições de colecionador e mangás.',
    iconName: 'BookOpen',
    accentColor: '#3b82f6',
    itemSingular: 'exemplar',
    itemPlural: 'exemplares',
    defaultCategories: ['Ficção', 'Não-Ficção', 'HQ / Graphic Novel', 'Mangá', 'Técnico', 'Edição de Luxo'],
    conditionOptions: ['Novo / Lacrado', 'Ótimo estado', 'Bom estado', 'Relíquia / Antigo'],
    fields: [
      { key: 'autor', label: 'Autor(a)', type: 'text', placeholder: 'Ex.: Machado de Assis, Alan Moore', required: true, showInCard: true, filterable: true },
      { key: 'editora', label: 'Editora', type: 'text', placeholder: 'Ex.: Panini, DarkSide, Companhia das Letras', showInCard: true, filterable: true },
      { key: 'volume', label: 'Volume / Edição', type: 'text', placeholder: 'Ex.: Vol. 01, 1ª Edição', showInCard: true },
      { key: 'isbn', label: 'ISBN', type: 'text', placeholder: '978-...' },
      { key: 'lido', label: 'Já lido', type: 'boolean', filterable: true }
    ],
    aiScannerPrompt:
      'Identifique título, autor, editora e sinopse curta deste livro ou quadrinho em português.'
  },
  watches: {
    id: 'watches',
    name: 'Relógios',
    shortName: 'Relógios',
    description: 'Acompanhe calibres, referências, revisões e valorização de relógios mecânicos e quartz.',
    iconName: 'Watch',
    accentColor: '#06b6d4',
    itemSingular: 'relógio',
    itemPlural: 'relógios',
    defaultCategories: ['Diver', 'Dress', 'Cronógrafo', 'Field / Militar', 'Vintage', 'Digital / G-Shock'],
    conditionOptions: ['Full Set (Caixa + Documentos)', 'Somente relógio', 'Vintage Original', 'Revisado'],
    fields: [
      { key: 'marca', label: 'Marca', type: 'text', placeholder: 'Ex.: Seiko, Orient, Casio, Omega', required: true, showInCard: true, filterable: true },
      { key: 'referencia', label: 'Referência / Calibre', type: 'text', placeholder: 'Ex.: SKX007 / 7S26', showInCard: true },
      { key: 'movimento', label: 'Movimento', type: 'select', options: ['Automático', 'Corda Manual', 'Quartz', 'Solar', 'Kinetic / Spring Drive'], showInCard: true, filterable: true },
      { key: 'diametro', label: 'Diâmetro (mm)', type: 'text', placeholder: 'Ex.: 40mm' }
    ],
    aiScannerPrompt:
      'Identifique marca, modelo provável, tipo de movimento e referência visual deste relógio em português.'
  },
  custom: {
    id: 'custom',
    name: 'Coleção Personalizada',
    shortName: 'Personalizada',
    description: 'Crie uma coleção totalmente livre com os campos que você escolher.',
    iconName: 'FolderKanban',
    accentColor: '#6366f1',
    itemSingular: 'item',
    itemPlural: 'itens',
    defaultCategories: ['Geral', 'Destaques', 'Raridades'],
    conditionOptions: ['Novo / Lacrado', 'Ótimo estado', 'Bom estado', 'Usado'],
    fields: [
      { key: 'origem', label: 'Fabricante / Origem', type: 'text', placeholder: 'Opcional', showInCard: true },
      { key: 'ano', label: 'Ano', type: 'year', placeholder: 'Ex.: 2024', showInCard: true }
    ],
    aiScannerPrompt:
      'Analise o item colecionável na imagem e forneça uma descrição técnica organizada em português.'
  }
};

export const TEMPLATE_LIST: CollectionTemplate[] = Object.values(COLLECTION_TEMPLATES);

export function getTemplateById(id: CollectionTemplateId): CollectionTemplate {
  return COLLECTION_TEMPLATES[id] ?? COLLECTION_TEMPLATES.custom;
}

export function getAvailableTemplates(enableUniversal: boolean): CollectionTemplate[] {
  if (enableUniversal) {
    return TEMPLATE_LIST;
  }
  return [COLLECTION_TEMPLATES.diecast];
}

export function getEffectiveFields(
  collection: Pick<Collection, 'templateId' | 'customFields'>
): FieldDefinition[] {
  const template = getTemplateById(collection.templateId);
  const existingKeys = new Set(template.fields.map((f) => f.key));
  const extra = (collection.customFields ?? []).filter((f) => !existingKeys.has(f.key));
  return [...template.fields, ...extra];
}
