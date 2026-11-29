import type { Collection, CollectionItem, ItemPhoto } from '../domain/types';
import { db } from '../storage/db';
import { processImageToBlobs } from '../storage/imageService';
import { supabase } from './supabaseClient';

export interface SyncReport {
  pushedCollections: number;
  pushedItems: number;
  pushedPhotos: number;
  pulledCollections: number;
  pulledItems: number;
  pulledPhotos: number;
  syncedAt: string;
}

const PHOTOS_BUCKET = 'collection-photos';

interface RemoteCollectionRow {
  id: string;
  owner_id: string;
  template_id: Collection['templateId'];
  name: string;
  description: string;
  categories: string[];
  custom_fields: Collection['customFields'];
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface RemoteItemRow {
  id: string;
  collection_id: string;
  owner_id: string;
  title: string;
  subtitle: string;
  category: string;
  status: CollectionItem['status'];
  condition: string;
  purchase_price: number | null;
  estimated_value: number | null;
  currency: string;
  purchase_location: string;
  acquired_at: string;
  rating: number;
  story: string;
  notes: string;
  tags: string[];
  attributes: CollectionItem['attributes'];
  primary_photo_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface RemotePhotoRow {
  id: string;
  item_id: string;
  collection_id: string;
  owner_id: string;
  storage_path: string;
  mime_type: string;
  width: number;
  height: number;
  sort_order: number;
  created_at: string;
}

export async function syncWithCloud(userId: string): Promise<SyncReport> {
  if (!supabase) {
    throw new Error('Sincronização em nuvem não configurada neste ambiente.');
  }

  let pushedCollections = 0;
  let pushedItems = 0;
  let pushedPhotos = 0;
  let pulledCollections = 0;
  let pulledItems = 0;
  let pulledPhotos = 0;

  // 1. PUSH: Coleções pendentes
  const pendingCols = await db.collections.where('syncStatus').equals('pending').toArray();
  if (pendingCols.length > 0) {
    const rows: RemoteCollectionRow[] = pendingCols.map((c) => ({
      id: c.id,
      owner_id: userId,
      template_id: c.templateId,
      name: c.name,
      description: c.description,
      categories: c.categories,
      custom_fields: c.customFields,
      created_at: c.createdAt,
      updated_at: c.updatedAt,
      deleted_at: c.deletedAt ?? null
    }));

    const { error } = await supabase.from('collections').upsert(rows, { onConflict: 'id' });
    if (error) throw new Error(`Falha ao enviar coleções: ${error.message}`);

    for (const c of pendingCols) {
      await db.collections.update(c.id, { syncStatus: 'synced', ownerId: userId });
    }
    pushedCollections = pendingCols.length;
  }

  // 2. PUSH: Itens pendentes
  const pendingItems = await db.items.where('syncStatus').equals('pending').toArray();
  if (pendingItems.length > 0) {
    const rows: RemoteItemRow[] = pendingItems.map((i) => ({
      id: i.id,
      collection_id: i.collectionId,
      owner_id: userId,
      title: i.title,
      subtitle: i.subtitle,
      category: i.category,
      status: i.status,
      condition: i.condition,
      purchase_price: i.purchasePrice,
      estimated_value: i.estimatedValue,
      currency: i.currency,
      purchase_location: i.purchaseLocation,
      acquired_at: i.acquiredAt,
      rating: i.rating,
      story: i.story,
      notes: i.notes,
      tags: i.tags,
      attributes: i.attributes,
      primary_photo_id: i.primaryPhotoId,
      created_at: i.createdAt,
      updated_at: i.updatedAt,
      deleted_at: i.deletedAt ?? null
    }));

    const { error } = await supabase.from('collection_items').upsert(rows, { onConflict: 'id' });
    if (error) throw new Error(`Falha ao enviar itens: ${error.message}`);

    for (const i of pendingItems) {
      await db.items.update(i.id, { syncStatus: 'synced', ownerId: userId });
    }
    pushedItems = pendingItems.length;
  }

  // 3. PUSH: Fotos pendentes para Storage privado
  const pendingPhotos = await db.photos.where('syncStatus').equals('pending').toArray();
  for (const photo of pendingPhotos) {
    const ext = photo.mimeType.includes('webp') ? 'webp' : 'jpg';
    const storagePath = `${userId}/${photo.collectionId}/${photo.itemId}/${photo.id}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from(PHOTOS_BUCKET)
      .upload(storagePath, photo.blob, { contentType: photo.mimeType, upsert: true });

    if (uploadErr) {
      throw new Error(`Falha ao enviar foto: ${uploadErr.message}`);
    }

    const photoRow: RemotePhotoRow = {
      id: photo.id,
      item_id: photo.itemId,
      collection_id: photo.collectionId,
      owner_id: userId,
      storage_path: storagePath,
      mime_type: photo.mimeType,
      width: photo.width,
      height: photo.height,
      sort_order: photo.order,
      created_at: photo.createdAt
    };

    const { error: metaErr } = await supabase.from('item_photos').upsert(photoRow, { onConflict: 'id' });
    if (metaErr) throw new Error(`Falha ao salvar metadados da foto: ${metaErr.message}`);

    await db.photos.update(photo.id, { syncStatus: 'synced', remotePath: storagePath });
    pushedPhotos++;
  }

  // 4. PULL: Coleções da nuvem
  const { data: remoteCols, error: colErr } = await supabase
    .from('collections')
    .select('*')
    .eq('owner_id', userId);
  if (colErr) throw new Error(`Falha ao baixar coleções: ${colErr.message}`);

  for (const row of (remoteCols ?? []) as RemoteCollectionRow[]) {
    const local = await db.collections.get(row.id);
    if (!local || row.updated_at > local.updatedAt) {
      await db.collections.put({
        id: row.id,
        templateId: row.template_id,
        name: row.name,
        description: row.description ?? '',
        categories: row.categories ?? [],
        customFields: row.custom_fields ?? [],
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        syncStatus: 'synced',
        ownerId: row.owner_id,
        deletedAt: row.deleted_at
      });
      pulledCollections++;
    }
  }

  // 5. PULL: Itens da nuvem
  const { data: remoteItems, error: itemErr } = await supabase
    .from('collection_items')
    .select('*')
    .eq('owner_id', userId);
  if (itemErr) throw new Error(`Falha ao baixar itens: ${itemErr.message}`);

  for (const row of (remoteItems ?? []) as RemoteItemRow[]) {
    const local = await db.items.get(row.id);
    if (!local || row.updated_at > local.updatedAt) {
      await db.items.put({
        id: row.id,
        collectionId: row.collection_id,
        title: row.title,
        subtitle: row.subtitle ?? '',
        category: row.category,
        status: row.status,
        condition: row.condition ?? '',
        purchasePrice: row.purchase_price,
        estimatedValue: row.estimated_value,
        currency: row.currency ?? 'BRL',
        purchaseLocation: row.purchase_location ?? '',
        acquiredAt: row.acquired_at ?? '',
        rating: row.rating ?? 0,
        story: row.story ?? '',
        notes: row.notes ?? '',
        tags: row.tags ?? [],
        attributes: row.attributes ?? {},
        primaryPhotoId: row.primary_photo_id,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        syncStatus: 'synced',
        ownerId: row.owner_id,
        deletedAt: row.deleted_at
      });
      pulledItems++;
    }
  }

  // 6. PULL: Fotos ausentes localmente
  const { data: remotePhotos, error: photoErr } = await supabase
    .from('item_photos')
    .select('*')
    .eq('owner_id', userId);
  if (photoErr) throw new Error(`Falha ao baixar lista de fotos: ${photoErr.message}`);

  for (const row of (remotePhotos ?? []) as RemotePhotoRow[]) {
    const local = await db.photos.get(row.id);
    if (local) continue;

    const { data: blobData, error: dlErr } = await supabase.storage
      .from(PHOTOS_BUCKET)
      .download(row.storage_path);
    if (dlErr || !blobData) continue;

    const processed = await processImageToBlobs(blobData);
    const photo: ItemPhoto = {
      id: row.id,
      itemId: row.item_id,
      collectionId: row.collection_id,
      blob: blobData,
      thumbnailBlob: processed.thumbnailBlob,
      mimeType: row.mime_type || processed.mimeType,
      width: row.width || processed.width,
      height: row.height || processed.height,
      order: row.sort_order ?? 0,
      createdAt: row.created_at,
      remotePath: row.storage_path,
      syncStatus: 'synced'
    };
    await db.photos.put(photo);
    pulledPhotos++;
  }

  const syncedAt = new Date().toISOString();
  const settings = await db.settings.get('app');
  if (settings) {
    const activeCols = (await db.collections.toArray()).filter((c) => !c.deletedAt);
    await db.settings.put({
      ...settings,
      lastSyncedAt: syncedAt,
      onboardingCompleted: settings.onboardingCompleted || activeCols.length > 0,
      activeCollectionId: settings.activeCollectionId ?? activeCols[0]?.id ?? null
    });
  }

  return {
    pushedCollections,
    pushedItems,
    pushedPhotos,
    pulledCollections,
    pulledItems,
    pulledPhotos,
    syncedAt
  };
}

/**
 * Exclui definitivamente a conta e todos os dados na nuvem do usuário autenticado,
 * atendendo à política obrigatória de Account Deletion da Google Play Store.
 */
export async function deleteCloudAccountAndSignOut(): Promise<void> {
  if (!supabase) {
    throw new Error('Serviço em nuvem não configurado.');
  }
  const { error } = await supabase.rpc('delete_my_account');
  if (error) {
    throw new Error(`Não foi possível excluir a conta na nuvem: ${error.message}`);
  }
  await supabase.auth.signOut();
}
