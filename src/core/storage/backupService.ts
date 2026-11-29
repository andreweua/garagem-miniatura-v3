import JSZip from 'jszip';
import type { Collection, CollectionItem, ItemPhoto } from '../domain/types';
import { db, type CollectionDatabase } from './db';
import { CollectionRepository } from './collectionRepository';
import { processImageToBlobs } from './imageService';

interface BackupManifest {
  format: 'pereiralabs-collection-backup';
  schemaVersion: 3;
  exportedAt: string;
  collectionsCount: number;
  itemsCount: number;
  photosCount: number;
}

interface BackupPayload {
  collections: Collection[];
  items: CollectionItem[];
  photoIndex: {
    id: string;
    itemId: string;
    collectionId: string;
    mimeType: string;
    width: number;
    height: number;
    order: number;
    createdAt: string;
    fileName: string;
  }[];
}

export interface ImportSummary {
  collectionsImported: number;
  itemsImported: number;
  photosImported: number;
}

async function toUint8Array(data: Blob | ArrayBuffer | Uint8Array): Promise<Uint8Array> {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (typeof data.arrayBuffer === 'function') {
    return new Uint8Array(await data.arrayBuffer());
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(new Uint8Array(reader.result));
      } else {
        reject(new Error('Falha ao ler bytes do arquivo.'));
      }
    };
    reader.onerror = () => reject(new Error('Erro ao ler arquivo binário.'));
    reader.readAsArrayBuffer(data);
  });
}

export async function exportFullBackupZip(database: CollectionDatabase = db): Promise<Blob> {
  const zip = new JSZip();
  const collections = (await database.collections.toArray()).filter((c) => !c.deletedAt);
  const collectionIds = new Set(collections.map((c) => c.id));
  const items = (await database.items.toArray()).filter(
    (i) => !i.deletedAt && collectionIds.has(i.collectionId)
  );
  const itemIds = new Set(items.map((i) => i.id));
  const photos = (await database.photos.toArray()).filter((p) => itemIds.has(p.itemId));

  const photosFolder = zip.folder('photos');
  const photoIndex: BackupPayload['photoIndex'] = [];

  for (const photo of photos) {
    const ext = photo.mimeType.includes('webp')
      ? 'webp'
      : photo.mimeType.includes('png')
        ? 'png'
        : 'jpg';
    const fileName = `${photo.id}.${ext}`;
    const bytes = await toUint8Array(photo.blob);
    photosFolder?.file(fileName, bytes);
    photoIndex.push({
      id: photo.id,
      itemId: photo.itemId,
      collectionId: photo.collectionId,
      mimeType: photo.mimeType,
      width: photo.width,
      height: photo.height,
      order: photo.order,
      createdAt: photo.createdAt,
      fileName
    });
  }

  const manifest: BackupManifest = {
    format: 'pereiralabs-collection-backup',
    schemaVersion: 3,
    exportedAt: new Date().toISOString(),
    collectionsCount: collections.length,
    itemsCount: items.length,
    photosCount: photoIndex.length
  };

  const payload: BackupPayload = { collections, items, photoIndex };
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('data.json', JSON.stringify(payload, null, 2));

  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

export async function importBackupZip(
  zipFile: Blob | ArrayBuffer | Uint8Array,
  database: CollectionDatabase = db
): Promise<ImportSummary> {
  const zipBytes = await toUint8Array(zipFile);
  const zip = await JSZip.loadAsync(zipBytes);
  const manifestText = await zip.file('manifest.json')?.async('string');
  const dataText = await zip.file('data.json')?.async('string');

  if (!manifestText || !dataText) {
    throw new Error('Arquivo de backup inválido: manifest.json ou data.json ausente.');
  }

  const manifest = JSON.parse(manifestText) as Partial<BackupManifest>;
  if (manifest.format !== 'pereiralabs-collection-backup') {
    throw new Error('Formato de backup não reconhecido.');
  }

  const payload = JSON.parse(dataText) as BackupPayload;
  let collectionsImported = 0;
  let itemsImported = 0;
  let photosImported = 0;

  for (const col of payload.collections ?? []) {
    await database.collections.put({ ...col, syncStatus: 'pending', deletedAt: null });
    collectionsImported++;
  }

  for (const item of payload.items ?? []) {
    await database.items.put({ ...item, syncStatus: 'pending', deletedAt: null });
    itemsImported++;
  }

  for (const meta of payload.photoIndex ?? []) {
    const file = zip.file(`photos/${meta.fileName}`);
    if (!file) continue;
    const bytes = await file.async('arraybuffer');
    const rawBlob = new Blob([bytes], { type: meta.mimeType || 'image/jpeg' });
    const processed = await processImageToBlobs(rawBlob);
    const photo: ItemPhoto = {
      id: meta.id,
      itemId: meta.itemId,
      collectionId: meta.collectionId,
      blob: rawBlob,
      thumbnailBlob: processed.thumbnailBlob,
      mimeType: meta.mimeType || processed.mimeType,
      width: meta.width || processed.width,
      height: meta.height || processed.height,
      order: meta.order ?? 0,
      createdAt: meta.createdAt || new Date().toISOString(),
      remotePath: null,
      syncStatus: 'pending'
    };
    await database.photos.put(photo);
    photosImported++;
  }

  if (payload.collections?.[0]) {
    const settings = await database.settings.get('app');
    if (settings) {
      await database.settings.put({
        ...settings,
        onboardingCompleted: true,
        activeCollectionId: settings.activeCollectionId ?? payload.collections[0].id
      });
    }
  }

  return { collectionsImported, itemsImported, photosImported };
}

interface LegacyCarItem {
  id?: number;
  marca?: string;
  modelo?: string;
  ano?: string;
  fabricante?: string;
  categoria?: string;
  foto?: string;
  precoCompra?: string | number;
  localCompra?: string;
  escala?: string;
  historia?: string;
}

interface LegacyExportShape {
  customCars?: LegacyCarItem[];
  cars?: LegacyCarItem[];
  stories?: Record<string, { story?: string }>;
  customPhotos?: Record<string, string>;
  customSpecs?: Record<
    string,
    { precoCompra?: string; localCompra?: string; fabricante?: string; escala?: string }
  >;
}

function parseLegacyPrice(raw?: string | number): number | null {
  if (typeof raw === 'number' && !Number.isNaN(raw)) return raw;
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

/**
 * Migra exportações JSON da versão legada v2.9.x do Garagem em Miniatura
 * diretamente para uma coleção v3.0 no IndexedDB.
 */
export async function importLegacyV2Json(
  rawJson: string,
  targetCollectionId?: string,
  database: CollectionDatabase = db
): Promise<ImportSummary> {
  const repo = new CollectionRepository(database);
  const parsed = JSON.parse(rawJson) as LegacyExportShape | LegacyCarItem[];

  let legacyCars: LegacyCarItem[] = [];
  let storiesMap: Record<string, { story?: string }> = {};
  let photosMap: Record<string, string> = {};
  let specsMap: NonNullable<LegacyExportShape['customSpecs']> = {};

  if (Array.isArray(parsed)) {
    legacyCars = parsed;
  } else if (parsed && typeof parsed === 'object') {
    legacyCars = parsed.customCars ?? parsed.cars ?? [];
    storiesMap = parsed.stories ?? {};
    photosMap = parsed.customPhotos ?? {};
    specsMap = parsed.customSpecs ?? {};
  }

  if (legacyCars.length === 0) {
    throw new Error('Nenhum veículo encontrado no JSON da v2.9.');
  }

  let collectionId = targetCollectionId;
  let collectionsImported = 0;

  if (!collectionId) {
    const col = await repo.createCollection({
      templateId: 'diecast',
      name: 'Garagem Migrada (v2.9)',
      description: 'Acervo importado da versão anterior do Garagem em Miniatura.'
    });
    collectionId = col.id;
    collectionsImported = 1;
  }

  let itemsImported = 0;
  let photosImported = 0;

  for (const car of legacyCars) {
    const idKey = car.id !== undefined ? String(car.id) : '';
    const specOverride = idKey ? specsMap[idKey] : undefined;
    const storyEntry = idKey ? storiesMap[idKey]?.story : undefined;

    const marca = (car.marca ?? '').trim();
    const modelo = (car.modelo ?? '').trim();
    const title = [marca, modelo].filter(Boolean).join(' ') || `Miniatura #${idKey || itemsImported + 1}`;
    const fabricante = (specOverride?.fabricante ?? car.fabricante ?? '').replace(/^—$/, '').trim();
    const escala = (specOverride?.escala ?? car.escala ?? '').replace(/^—$/, '').trim();
    const ano = (car.ano ?? '').trim();
    const category = (car.categoria ?? 'Clássico').trim() || 'Clássico';

    const created = await repo.createItem({
      collectionId,
      title,
      subtitle: [ano, escala, fabricante].filter(Boolean).join(' • '),
      category,
      status: 'owned',
      condition: 'Ótimo estado',
      purchasePrice: parseLegacyPrice(specOverride?.precoCompra ?? car.precoCompra),
      estimatedValue: null,
      currency: 'BRL',
      purchaseLocation: (specOverride?.localCompra ?? car.localCompra ?? '').trim(),
      acquiredAt: '',
      rating: 0,
      story: (storyEntry ?? car.historia ?? '').trim(),
      notes: idKey ? `ID legado v2.9: #${idKey}` : '',
      tags: ['migrado-v2'],
      attributes: {
        ...(marca ? { marca } : {}),
        ...(modelo ? { modelo } : {}),
        ...(ano ? { ano } : {}),
        ...(escala ? { escala } : {}),
        ...(fabricante ? { fabricante } : {})
      }
    });
    itemsImported++;

    const photoDataUrl = (idKey && photosMap[idKey]) || (car.foto?.startsWith('data:image/') ? car.foto : '');
    if (photoDataUrl) {
      await repo.addPhoto(created.id, photoDataUrl, true);
      photosImported++;
    }
  }

  return { collectionsImported, itemsImported, photosImported };
}

/**
 * Cria 4 miniaturas demonstrativas leves (sem fotos pesadas embutidas)
 * para novos usuários explorarem o app imediatamente se desejarem.
 */
export async function seedDemoDiecastCollection(database: CollectionDatabase = db): Promise<Collection> {
  const repo = new CollectionRepository(database);
  const collection = await repo.createCollection({
    templateId: 'diecast',
    name: 'Minha Garagem (Exemplo)',
    description: 'Miniaturas demonstrativas para explorar filtros, fichas técnicas e estatísticas.'
  });

  const demos = [
    {
      title: 'Porsche 911 GT3 RS',
      subtitle: '2023 • 1:64 • Mini GT',
      category: 'Esportivo',
      condition: 'Lacrado (Blister / Caixa)',
      purchasePrice: 95,
      estimatedValue: 130,
      purchaseLocation: 'Loja Especializada',
      acquiredAt: '2026-03-14',
      rating: 5,
      story: 'Réplica fiel do 992 GT3 RS com aerodinâmica ativa e acabamento detalhado em pintura metálica.',
      tags: ['porsche', 'alemão', 'destaque'],
      attributes: {
        marca: 'Porsche',
        modelo: '911 GT3 RS',
        ano: '2023',
        escala: '1:64',
        fabricante: 'Mini GT',
        serie: 'Weissach Package',
        cor: 'Prata GT',
        edicaoLimitada: true
      }
    },
    {
      title: 'Volkswagen Fusca 1300',
      subtitle: '1972 • 1:43 • Welly',
      category: 'Nacional',
      condition: 'Mint (Solto perfeito)',
      purchasePrice: 54.9,
      estimatedValue: 75,
      purchaseLocation: 'Feira de Colecionadores',
      acquiredAt: '2026-01-20',
      rating: 5,
      story: 'Ícone das ruas brasileiras, com portas articuladas e interior bege clássico.',
      tags: ['clássico', 'volkswagen', 'brasil'],
      attributes: {
        marca: 'Volkswagen',
        modelo: 'Fusca 1300',
        ano: '1972',
        escala: '1:43',
        fabricante: 'Welly',
        serie: 'Clássicos Nacionais',
        cor: 'Azul Diamante',
        edicaoLimitada: false
      }
    },
    {
      title: 'Ford Mustang Fastback',
      subtitle: '1967 • 1:64 • Hot Wheels',
      category: 'Muscle Car',
      condition: 'Ótimo estado',
      purchasePrice: 22.9,
      estimatedValue: 35,
      purchaseLocation: 'Ri Happy',
      acquiredAt: '2026-05-02',
      rating: 4,
      story: 'Um dos pony cars mais emblemáticos da década de 60, com faixas esportivas no capô.',
      tags: ['muscle', 'v8', 'hotwheels'],
      attributes: {
        marca: 'Ford',
        modelo: 'Mustang Fastback',
        ano: '1967',
        escala: '1:64',
        fabricante: 'Hot Wheels',
        serie: 'Muscle Mania',
        cor: 'Verde Highland',
        edicaoLimitada: false
      }
    },
    {
      title: 'Nissan Skyline GT-R R34',
      subtitle: '1999 • 1:64 • Hot Wheels',
      category: 'JDM / Importado',
      status: 'wishlist' as const,
      condition: 'Lacrado (Blister / Caixa)',
      purchasePrice: null,
      estimatedValue: 180,
      purchaseLocation: '',
      acquiredAt: '',
      rating: 5,
      story: 'Alvo prioritário para a coleção JDM na pintura Bayside Blue.',
      tags: ['jdm', 'wishlist', 'nissan'],
      attributes: {
        marca: 'Nissan',
        modelo: 'Skyline GT-R R34',
        ano: '1999',
        escala: '1:64',
        fabricante: 'Hot Wheels',
        serie: 'Car Culture Premium',
        cor: 'Bayside Blue',
        edicaoLimitada: true
      }
    }
  ];

  for (const demo of demos) {
    await repo.createItem({
      collectionId: collection.id,
      status: demo.status ?? 'owned',
      currency: 'BRL',
      notes: '',
      ...demo
    });
  }

  return collection;
}
