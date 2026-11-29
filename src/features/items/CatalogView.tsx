import { useDeferredValue, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Heart, Plus, Search, SlidersHorizontal, Star } from 'lucide-react';
import { getTemplateById } from '../../core/domain/templates';
import type { Collection, CollectionItem, ItemPhoto, ItemStatus } from '../../core/domain/types';
import { db } from '../../core/storage/db';
import { collectionRepo } from '../../core/storage/collectionRepository';
import { BlobImage } from '../../components/ui/BlobImage';

interface CatalogViewProps {
  collection: Collection;
  onAddItem: () => void;
  onSelectItem: (item: CollectionItem) => void;
}

type SortKey = 'recent' | 'alpha' | 'value_desc' | 'rating_desc';

export function CatalogView({ collection, onAddItem, onSelectItem }: CatalogViewProps) {
  const template = getTemplateById(collection.templateId);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<'all' | ItemStatus>('all');
  const [sortBy, setSortBy] = useState<SortKey>('recent');

  const items = useLiveQuery(
    () => collectionRepo.listItems(collection.id),
    [collection.id]
  );

  const photoMap = useLiveQuery(async () => {
    const photos = await db.photos.where('collectionId').equals(collection.id).toArray();
    const map = new Map<string, ItemPhoto>();
    for (const p of photos) {
      if (!map.has(p.itemId) || p.order === 0) {
        map.set(p.itemId, p);
      }
      map.set(p.id, p);
    }
    return map;
  }, [collection.id]);

  const filteredItems = useMemo(() => {
    const list = items ?? [];
    const q = deferredQuery.trim().toLowerCase();

    const matched = list.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (selectedCategory !== 'todos' && item.category !== selectedCategory) return false;
      if (!q) return true;

      const attrString = Object.values(item.attributes ?? {})
        .map((v) => String(v))
        .join(' ')
        .toLowerCase();

      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.purchaseLocation.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q)) ||
        attrString.includes(q)
      );
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'alpha') return a.title.localeCompare(b.title, 'pt-BR');
      if (sortBy === 'value_desc') {
        const va = a.estimatedValue ?? a.purchasePrice ?? 0;
        const vb = b.estimatedValue ?? b.purchasePrice ?? 0;
        return vb - va;
      }
      if (sortBy === 'rating_desc') return b.rating - a.rating;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [items, deferredQuery, selectedCategory, statusFilter, sortBy]);

  return (
    <div className="space-y-4">
      {/* Busca e Ordenação */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Buscar ${template.itemPlural}, marca, escala, tag...`}
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-amber-500 dark:border-slate-800 dark:bg-slate-900"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex items-center">
            <SlidersHorizontal className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Ordenar por"
              className="rounded-2xl border border-slate-200 bg-white py-2.5 pl-8 pr-3 text-xs font-semibold dark:border-slate-800 dark:bg-slate-900"
            >
              <option value="recent">Mais recentes</option>
              <option value="alpha">Ordem A–Z</option>
              <option value="value_desc">Maior valor</option>
              <option value="rating_desc">Melhor nota</option>
            </select>
          </div>
        </div>
      </div>

      {/* Filtros de Status */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {(
          [
            ['all', 'Todos'],
            ['owned', 'Na Coleção'],
            ['wishlist', 'Desejos'],
            ['trade', 'Troca'],
            ['sold', 'Vendidos']
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setStatusFilter(val)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              statusFilter === val
                ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Categorias da Coleção */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedCategory('todos')}
          className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
            selectedCategory === 'todos'
              ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400'
              : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
          }`}
        >
          Todas categorias
        </button>
        {collection.categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
              selectedCategory === cat
                ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grade de Itens */}
      {filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/60 px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900/40">
          <p className="text-sm font-bold">
            {(items?.length ?? 0) === 0
              ? `Sua coleção "${collection.name}" ainda está vazia`
              : 'Nenhum item encontrado com esses filtros'}
          </p>
          <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
            {(items?.length ?? 0) === 0
              ? `Cadastre sua primeira ${template.itemSingular} com foto, ficha técnica e valor.`
              : 'Tente limpar a busca ou trocar a categoria selecionada.'}
          </p>
          {(items?.length ?? 0) === 0 && (
            <button
              type="button"
              onClick={onAddItem}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              <Plus className="h-4 w-4" />
              Adicionar {template.itemSingular}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filteredItems.map((item) => {
            const thumb =
              (item.primaryPhotoId && photoMap?.get(item.primaryPhotoId)?.thumbnailBlob) ||
              photoMap?.get(item.id)?.thumbnailBlob ||
              null;

            return (
              <article
                key={item.id}
                onClick={() => onSelectItem(item)}
                className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-amber-500/50 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-950">
                  <BlobImage
                    blob={thumb}
                    alt={item.title}
                    fallbackIcon={template.iconName}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  {item.status === 'wishlist' && (
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-rose-600/90 px-2 py-0.5 text-[10px] font-bold text-white">
                      <Heart className="h-2.5 w-2.5 fill-white" />
                      Desejo
                    </span>
                  )}
                  {typeof item.attributes.escala === 'string' && item.attributes.escala && (
                    <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur">
                      {item.attributes.escala}
                    </span>
                  )}
                </div>

                <div className="space-y-1 p-3">
                  <div className="flex items-start justify-between gap-1">
                    <h3 className="line-clamp-1 text-sm font-bold leading-snug">{item.title}</h3>
                    {item.rating > 0 && (
                      <span className="flex shrink-0 items-center gap-0.5 text-[11px] font-bold text-amber-500">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {item.rating}
                      </span>
                    )}
                  </div>
                  <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                    {item.subtitle || item.category}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {item.category}
                    </span>
                    {item.purchasePrice !== null && (
                      <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: item.currency
                        }).format(item.purchasePrice)}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
