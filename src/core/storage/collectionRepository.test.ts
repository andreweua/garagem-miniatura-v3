import { beforeEach, describe, expect, it } from 'vitest';
import { CollectionDatabase } from './db';
import { CollectionRepository } from './collectionRepository';

describe('CollectionRepository (IndexedDB)', () => {
  let testDb: CollectionDatabase;
  let repo: CollectionRepository;

  beforeEach(async () => {
    testDb = new CollectionDatabase(`test_db_${Math.random().toString(36).slice(2)}`);
    repo = new CollectionRepository(testDb);
  });

  it('cria coleções de carrinhos e outros domínios com CRUD completo e estatísticas', async () => {
    const garage = await repo.createCollection({
      templateId: 'diecast',
      name: 'Garagem 1:64',
      description: 'Coleção independente'
    });

    const coins = await repo.createCollection({
      templateId: 'coins',
      name: 'Moedas Antigas'
    });

    const allCollections = await repo.listCollections();
    expect(allCollections).toHaveLength(2);
    expect(coins.templateId).toBe('coins');

    const porsche = await repo.createItem({
      collectionId: garage.id,
      title: 'Porsche 911 GT3 RS',
      category: 'Esportivo',
      status: 'owned',
      purchasePrice: 100,
      estimatedValue: 150,
      attributes: { marca: 'Porsche', escala: '1:64', fabricante: 'Mini GT' }
    });

    await repo.createItem({
      collectionId: garage.id,
      title: 'Nissan Skyline R34',
      category: 'JDM / Importado',
      status: 'wishlist',
      purchasePrice: null,
      estimatedValue: 200,
      attributes: { marca: 'Nissan', escala: '1:64', fabricante: 'Hot Wheels' }
    });

    const stats = await repo.getCollectionStats(garage.id);
    expect(stats.totalItems).toBe(2);
    expect(stats.ownedCount).toBe(1);
    expect(stats.wishlistCount).toBe(1);
    expect(stats.totalInvested).toBe(100);
    expect(stats.totalEstimatedValue).toBe(150);

    await repo.updateItem(porsche.id, { rating: 5, purchasePrice: 120 });
    const updated = await repo.getItem(porsche.id);
    expect(updated?.rating).toBe(5);
    expect(updated?.purchasePrice).toBe(120);

    await repo.deleteItem(porsche.id);
    expect(await repo.getItem(porsche.id)).toBeUndefined();
    expect((await repo.listItems(garage.id)).length).toBe(1);
  });
});
