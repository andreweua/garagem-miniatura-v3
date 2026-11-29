import { describe, expect, it } from 'vitest';
import { CollectionDatabase } from './db';
import { CollectionRepository } from './collectionRepository';
import {
  exportFullBackupZip,
  importBackupZip,
  importLegacyV2Json
} from './backupService';

describe('Backup ZIP e Migração Legada v2.9', () => {
  it('exporta coleções, itens e fotos em .zip e restaura em um banco limpo', async () => {
    const dbA = new CollectionDatabase(`zip_src_${Math.random().toString(36).slice(2)}`);
    const repoA = new CollectionRepository(dbA);

    const col = await repoA.createCollection({
      templateId: 'diecast',
      name: 'Garagem Backup'
    });
    const item = await repoA.createItem({
      collectionId: col.id,
      title: 'Ferrari F40',
      category: 'Esportivo',
      purchasePrice: 89.9,
      attributes: { marca: 'Ferrari', escala: '1:64' }
    });
    const fakePhoto = new Blob(['fake-image-bytes'], { type: 'image/jpeg' });
    await repoA.addPhoto(item.id, fakePhoto, true);

    const zipBlob = await exportFullBackupZip(dbA);
    expect(zipBlob.size).toBeGreaterThan(0);

    const dbB = new CollectionDatabase(`zip_dst_${Math.random().toString(36).slice(2)}`);
    const summary = await importBackupZip(zipBlob, dbB);
    expect(summary.collectionsImported).toBe(1);
    expect(summary.itemsImported).toBe(1);
    expect(summary.photosImported).toBe(1);

    const repoB = new CollectionRepository(dbB);
    const restoredItems = await repoB.listItems(col.id);
    expect(restoredItems[0]?.title).toBe('Ferrari F40');
    const restoredPhotos = await repoB.listPhotos(item.id);
    expect(restoredPhotos).toHaveLength(1);
  });

  it('migra exportação JSON da v2.9.6 preservando specs, histórias e preços', async () => {
    const dbMig = new CollectionDatabase(`mig_${Math.random().toString(36).slice(2)}`);
    const legacyPayload = JSON.stringify({
      customCars: [
        {
          id: 107,
          marca: 'Peugeot',
          modelo: '207 Passion Sedan',
          ano: '2008',
          fabricante: 'Welly',
          categoria: 'Nacional',
          escala: '1:43',
          precoCompra: 'R$ 49,90',
          localCompra: 'Feira Local',
          historia: 'História preservada da v2.9.'
        }
      ]
    });

    const summary = await importLegacyV2Json(legacyPayload, undefined, dbMig);
    expect(summary.collectionsImported).toBe(1);
    expect(summary.itemsImported).toBe(1);

    const repo = new CollectionRepository(dbMig);
    const cols = await repo.listCollections();
    const items = await repo.listItems(cols[0].id);
    expect(items[0].title).toBe('Peugeot 207 Passion Sedan');
    expect(items[0].purchasePrice).toBeCloseTo(49.9);
    expect(items[0].attributes.escala).toBe('1:43');
    expect(items[0].story).toContain('História preservada');
  });
});
