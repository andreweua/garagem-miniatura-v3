import Dexie, { type EntityTable } from 'dexie';
import { FLAVOR_CONFIG } from '../domain/flavor';
import type { AppSettings, Collection, CollectionItem, ItemPhoto } from '../domain/types';

export class CollectionDatabase extends Dexie {
  collections!: EntityTable<Collection, 'id'>;
  items!: EntityTable<CollectionItem, 'id'>;
  photos!: EntityTable<ItemPhoto, 'id'>;
  settings!: EntityTable<AppSettings, 'id'>;

  constructor(name = 'garagem_miniatura_v3') {
    super(name);
    this.version(1).stores({
      collections: 'id, templateId, updatedAt, syncStatus, deletedAt',
      items: 'id, collectionId, category, status, updatedAt, syncStatus, deletedAt',
      photos: 'id, itemId, collectionId, order, syncStatus',
      settings: 'id'
    });
  }
}

export const db = new CollectionDatabase();

export const DEFAULT_APP_SETTINGS: AppSettings = {
  id: 'app',
  theme: 'dark',
  currency: 'BRL',
  enableUniversalTemplates: FLAVOR_CONFIG.universalTemplatesByDefault,
  onboardingCompleted: false,
  activeCollectionId: null,
  lastSyncedAt: null
};

export async function ensureAppSettings(database: CollectionDatabase = db): Promise<AppSettings> {
  const existing = await database.settings.get('app');
  if (existing) {
    return existing;
  }
  await database.settings.put(DEFAULT_APP_SETTINGS);
  return DEFAULT_APP_SETTINGS;
}
