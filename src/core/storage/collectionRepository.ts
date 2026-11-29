import { getTemplateById } from '../domain/templates';
import type {
  AppSettings,
  Collection,
  CollectionItem,
  CollectionTemplateId,
  ItemPhoto
} from '../domain/types';
import {
  collectionInputSchema,
  collectionItemInputSchema,
  type CollectionInput,
  type CollectionItemInput
} from '../domain/validation';
import { db, ensureAppSettings, type CollectionDatabase } from './db';
import { processImageToBlobs } from './imageService';

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export interface CollectionStats {
  totalItems: number;
  ownedCount: number;
  wishlistCount: number;
  tradeCount: number;
  soldCount: number;
  totalInvested: number;
  totalEstimatedValue: number;
  byCategory: { category: string; count: number }[];
  byAttributeTop: { label: string; count: number }[];
}

export class CollectionRepository {
  private readonly database: CollectionDatabase;

  constructor(database: CollectionDatabase = db) {
    this.database = database;
  }

  async getSettings(): Promise<AppSettings> {
    return ensureAppSettings(this.database);
  }

  async updateSettings(patch: Partial<Omit<AppSettings, 'id'>>): Promise<AppSettings> {
    const current = await this.getSettings();
    const updated: AppSettings = { ...current, ...patch, id: 'app' };
    await this.database.settings.put(updated);
    return updated;
  }

  async listCollections(): Promise<Collection[]> {
    const all = await this.database.collections.orderBy('updatedAt').reverse().toArray();
    return all.filter((c) => !c.deletedAt);
  }

  async getCollection(id: string): Promise<Collection | undefined> {
    const found = await this.database.collections.get(id);
    return found && !found.deletedAt ? found : undefined;
  }

  async createCollection(raw: Partial<CollectionInput> & { templateId: CollectionTemplateId; name: string }): Promise<Collection> {
    const template = getTemplateById(raw.templateId);
    const parsed = collectionInputSchema.parse({
      name: raw.name,
      description: raw.description ?? '',
      templateId: raw.templateId,
      categories: raw.categories && raw.categories.length > 0 ? raw.categories : template.defaultCategories,
      customFields: raw.customFields ?? []
    });

    const timestamp = nowIso();
    const collection: Collection = {
      id: newId(),
      templateId: parsed.templateId,
      name: parsed.name,
      description: parsed.description,
      categories: parsed.categories,
      customFields: parsed.customFields,
      createdAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'pending',
      ownerId: null,
      deletedAt: null
    };

    await this.database.collections.put(collection);
    await this.updateSettings({ activeCollectionId: collection.id, onboardingCompleted: true });
    return collection;
  }

  async updateCollection(id: string, patch: Partial<CollectionInput>): Promise<Collection> {
    const existing = await this.database.collections.get(id);
    if (!existing || existing.deletedAt) {
      throw new Error('Coleção não encontrada.');
    }

    const parsed = collectionInputSchema.parse({
      name: patch.name ?? existing.name,
      description: patch.description ?? existing.description,
      templateId: patch.templateId ?? existing.templateId,
      categories: patch.categories ?? existing.categories,
      customFields: patch.customFields ?? existing.customFields
    });

    const updated: Collection = {
      ...existing,
      ...parsed,
      updatedAt: nowIso(),
      syncStatus: 'pending'
    };
    await this.database.collections.put(updated);
    return updated;
  }

  async deleteCollection(id: string): Promise<void> {
    const timestamp = nowIso();
    await this.database.transaction('rw', this.database.collections, this.database.items, this.database.photos, async () => {
      const existing = await this.database.collections.get(id);
      if (!existing) return;
      await this.database.collections.put({
        ...existing,
        deletedAt: timestamp,
        updatedAt: timestamp,
        syncStatus: 'pending'
      });

      const items = await this.database.items.where('collectionId').equals(id).toArray();
      for (const item of items) {
        await this.database.items.put({
          ...item,
          deletedAt: timestamp,
          updatedAt: timestamp,
          syncStatus: 'pending'
        });
      }
      await this.database.photos.where('collectionId').equals(id).delete();
    });

    const remaining = await this.listCollections();
    const settings = await this.getSettings();
    if (settings.activeCollectionId === id) {
      await this.updateSettings({ activeCollectionId: remaining[0]?.id ?? null });
    }
  }

  async listItems(collectionId: string): Promise<CollectionItem[]> {
    const list = await this.database.items.where('collectionId').equals(collectionId).toArray();
    return list
      .filter((item) => !item.deletedAt)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getItem(id: string): Promise<CollectionItem | undefined> {
    const found = await this.database.items.get(id);
    return found && !found.deletedAt ? found : undefined;
  }

  async createItem(raw: Partial<CollectionItemInput> & { collectionId: string; title: string; category: string }): Promise<CollectionItem> {
    const parsed = collectionItemInputSchema.parse(raw);
    const timestamp = nowIso();

    const item: CollectionItem = {
      id: newId(),
      collectionId: parsed.collectionId,
      title: parsed.title,
      subtitle: parsed.subtitle,
      category: parsed.category,
      status: parsed.status,
      condition: parsed.condition,
      purchasePrice: parsed.purchasePrice,
      estimatedValue: parsed.estimatedValue,
      currency: parsed.currency,
      purchaseLocation: parsed.purchaseLocation,
      acquiredAt: parsed.acquiredAt,
      rating: parsed.rating,
      story: parsed.story,
      notes: parsed.notes,
      tags: parsed.tags,
      attributes: parsed.attributes,
      primaryPhotoId: null,
      createdAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'pending',
      ownerId: null,
      deletedAt: null
    };

    await this.database.items.put(item);
    return item;
  }

  async updateItem(id: string, patch: Partial<CollectionItemInput>): Promise<CollectionItem> {
    const existing = await this.database.items.get(id);
    if (!existing || existing.deletedAt) {
      throw new Error('Item não encontrado.');
    }

    const parsed = collectionItemInputSchema.parse({
      collectionId: existing.collectionId,
      title: patch.title ?? existing.title,
      subtitle: patch.subtitle ?? existing.subtitle,
      category: patch.category ?? existing.category,
      status: patch.status ?? existing.status,
      condition: patch.condition ?? existing.condition,
      purchasePrice: patch.purchasePrice !== undefined ? patch.purchasePrice : existing.purchasePrice,
      estimatedValue: patch.estimatedValue !== undefined ? patch.estimatedValue : existing.estimatedValue,
      currency: patch.currency ?? existing.currency,
      purchaseLocation: patch.purchaseLocation ?? existing.purchaseLocation,
      acquiredAt: patch.acquiredAt ?? existing.acquiredAt,
      rating: patch.rating ?? existing.rating,
      story: patch.story ?? existing.story,
      notes: patch.notes ?? existing.notes,
      tags: patch.tags ?? existing.tags,
      attributes: patch.attributes ?? existing.attributes
    });

    const updated: CollectionItem = {
      ...existing,
      ...parsed,
      updatedAt: nowIso(),
      syncStatus: 'pending'
    };
    await this.database.items.put(updated);
    return updated;
  }

  async deleteItem(id: string): Promise<void> {
    const existing = await this.database.items.get(id);
    if (!existing) return;
    const timestamp = nowIso();
    await this.database.transaction('rw', this.database.items, this.database.photos, async () => {
      await this.database.items.put({
        ...existing,
        deletedAt: timestamp,
        updatedAt: timestamp,
        syncStatus: 'pending'
      });
      await this.database.photos.where('itemId').equals(id).delete();
    });
  }

  async addPhoto(itemId: string, source: Blob | string, setPrimary = true): Promise<ItemPhoto> {
    const item = await this.getItem(itemId);
    if (!item) {
      throw new Error('Item não encontrado para vincular foto.');
    }

    const existingPhotos = await this.database.photos.where('itemId').equals(itemId).toArray();
    const processed = await processImageToBlobs(source);
    const photo: ItemPhoto = {
      id: newId(),
      itemId,
      collectionId: item.collectionId,
      blob: processed.blob,
      thumbnailBlob: processed.thumbnailBlob,
      mimeType: processed.mimeType,
      width: processed.width,
      height: processed.height,
      order: existingPhotos.length,
      createdAt: nowIso(),
      remotePath: null,
      syncStatus: 'pending'
    };

    await this.database.photos.put(photo);

    if (setPrimary || !item.primaryPhotoId) {
      await this.database.items.update(itemId, {
        primaryPhotoId: photo.id,
        updatedAt: nowIso(),
        syncStatus: 'pending'
      });
    }

    return photo;
  }

  async listPhotos(itemId: string): Promise<ItemPhoto[]> {
    const list = await this.database.photos.where('itemId').equals(itemId).toArray();
    return list.sort((a, b) => a.order - b.order);
  }

  async deletePhoto(photoId: string): Promise<void> {
    const photo = await this.database.photos.get(photoId);
    if (!photo) return;
    await this.database.photos.delete(photoId);

    const item = await this.database.items.get(photo.itemId);
    if (item && item.primaryPhotoId === photoId) {
      const remaining = await this.listPhotos(photo.itemId);
      await this.database.items.update(photo.itemId, {
        primaryPhotoId: remaining[0]?.id ?? null,
        updatedAt: nowIso(),
        syncStatus: 'pending'
      });
    }
  }

  async setPrimaryPhoto(itemId: string, photoId: string): Promise<void> {
    await this.database.items.update(itemId, {
      primaryPhotoId: photoId,
      updatedAt: nowIso(),
      syncStatus: 'pending'
    });
  }

  async getCollectionStats(collectionId: string): Promise<CollectionStats> {
    const items = await this.listItems(collectionId);
    const collection = await this.getCollection(collectionId);
    const categoryCounts = new Map<string, number>();
    const attrCounts = new Map<string, number>();

    let ownedCount = 0;
    let wishlistCount = 0;
    let tradeCount = 0;
    let soldCount = 0;
    let totalInvested = 0;
    let totalEstimatedValue = 0;

    const highlightAttrKey =
      collection?.templateId === 'diecast'
        ? 'fabricante'
        : collection?.templateId === 'orchids' || collection?.templateId === 'flowers'
          ? 'genero'
          : collection?.templateId === 'vinyl'
            ? 'artista'
            : collection?.templateId === 'coins'
              ? 'pais'
              : collection?.templateId === 'books'
                ? 'editora'
                : 'marca';

    for (const item of items) {
      if (item.status === 'owned') ownedCount++;
      else if (item.status === 'wishlist') wishlistCount++;
      else if (item.status === 'trade') tradeCount++;
      else if (item.status === 'sold') soldCount++;

      if (item.status !== 'wishlist' && item.status !== 'sold') {
        if (typeof item.purchasePrice === 'number') totalInvested += item.purchasePrice;
        if (typeof item.estimatedValue === 'number') totalEstimatedValue += item.estimatedValue;
        else if (typeof item.purchasePrice === 'number') totalEstimatedValue += item.purchasePrice;
      }

      categoryCounts.set(item.category, (categoryCounts.get(item.category) ?? 0) + 1);

      const highlightVal = item.attributes?.[highlightAttrKey];
      if (typeof highlightVal === 'string' && highlightVal.trim()) {
        attrCounts.set(highlightVal.trim(), (attrCounts.get(highlightVal.trim()) ?? 0) + 1);
      }
    }

    const byCategory = [...categoryCounts.entries()]
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);

    const byAttributeTop = [...attrCounts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return {
      totalItems: items.length,
      ownedCount,
      wishlistCount,
      tradeCount,
      soldCount,
      totalInvested,
      totalEstimatedValue,
      byCategory,
      byAttributeTop
    };
  }
}

export const collectionRepo = new CollectionRepository();
