import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Calendar,
  Edit3,
  Expand,
  MapPin,
  Share2,
  Star,
  Tag,
  Trash2,
  X
} from 'lucide-react';
import { getEffectiveFields, getTemplateById } from '../../core/domain/templates';
import type { Collection, CollectionItem } from '../../core/domain/types';
import { shareItemText } from '../../core/native/capacitorBridge';
import { collectionRepo } from '../../core/storage/collectionRepository';
import { BlobImage } from '../../components/ui/BlobImage';
import { useToast } from '../../app/providers/ToastContext';

interface ItemDetailModalProps {
  item: CollectionItem | null;
  collection: Collection;
  onClose: () => void;
  onEdit: (item: CollectionItem) => void;
}

const STATUS_LABELS: Record<CollectionItem['status'], string> = {
  owned: 'Na Coleção',
  wishlist: 'Lista de Desejos',
  trade: 'Para Troca',
  sold: 'Vendido'
};

function formatMoney(value: number | null, currency: string): string {
  if (value === null) return '—';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(value);
}

export function ItemDetailModal({ item, collection, onClose, onEdit }: ItemDetailModalProps) {
  const { showToast } = useToast();
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  const photos = useLiveQuery(
    () => (item ? collectionRepo.listPhotos(item.id) : Promise.resolve([])),
    [item?.id]
  );

  if (!item) return null;

  const template = getTemplateById(collection.templateId);
  const fields = getEffectiveFields(collection);
  const photoList = photos ?? [];
  const activePhoto = photoList[activePhotoIndex] ?? photoList[0] ?? null;

  const handleDelete = async () => {
    if (!window.confirm(`Deseja remover "${item.title}" da sua coleção?`)) return;
    await collectionRepo.deleteItem(item.id);
    showToast('Item removido.', 'info');
    onClose();
  };

  const handleShare = async () => {
    const summaryLines = [
      `${item.title} (${item.category})`,
      item.subtitle,
      item.condition ? `Condição: ${item.condition}` : '',
      item.story ? `\n${item.story}` : ''
    ].filter(Boolean);
    const ok = await shareItemText(item.title, summaryLines.join('\n'));
    if (ok) showToast('Ficha compartilhada/copiada!', 'success');
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
        onClick={onClose}
      >
        <div
          className="flex max-h-[93vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Topo + Foto */}
          <div className="relative aspect-[16/10] w-full bg-slate-950">
            <BlobImage
              blob={activePhoto?.blob}
              alt={item.title}
              fallbackIcon={template.iconName}
              fallbackLabel="Sem foto cadastrada"
            />
            <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent p-3">
              <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                {STATUS_LABELS[item.status]} • {item.category}
              </span>
              <div className="flex items-center gap-1.5">
                {activePhoto && (
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    className="rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
                    aria-label="Ampliar foto"
                  >
                    <Expand className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
                  aria-label="Fechar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {photoList.length > 1 && (
              <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
                {photoList.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === activePhotoIndex ? 'w-6 bg-amber-400' : 'w-2 bg-white/60'
                    }`}
                    aria-label={`Foto ${idx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Conteúdo */}
          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight">{item.title}</h2>
                {item.subtitle && (
                  <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{item.subtitle}</p>
                )}
              </div>
              {item.rating > 0 && (
                <div className="flex shrink-0 items-center gap-0.5 rounded-xl bg-amber-500/10 px-2.5 py-1 text-amber-500">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="text-xs font-bold">{item.rating}/5</span>
                </div>
              )}
            </div>

            {/* Grade Financeira e Aquisição */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                <span className="text-[11px] uppercase tracking-wider text-slate-500">Pago</span>
                <p className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {formatMoney(item.purchasePrice, item.currency)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                <span className="text-[11px] uppercase tracking-wider text-slate-500">Estimado</span>
                <p className="mt-0.5 text-sm font-bold">
                  {formatMoney(item.estimatedValue, item.currency)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                <span className="text-[11px] uppercase tracking-wider text-slate-500">Condição</span>
                <p className="mt-0.5 truncate text-xs font-semibold">
                  {item.condition || '—'}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                <span className="text-[11px] uppercase tracking-wider text-slate-500">Aquisição</span>
                <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {item.acquiredAt || '—'}
                </p>
              </div>
            </div>

            {item.purchaseLocation && (
              <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3.5 py-2.5 text-xs text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                <MapPin className="h-4 w-4 shrink-0 text-amber-500" />
                <span>Adquirido em: <strong>{item.purchaseLocation}</strong></span>
              </div>
            )}

            {/* Ficha Técnica Dinâmica */}
            <div>
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                Especificações Técnicas
              </h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {fields.map((field) => {
                  const val = item.attributes[field.key];
                  if (val === undefined || val === '') return null;
                  const display =
                    typeof val === 'boolean' ? (val ? 'Sim' : 'Não') : String(val);
                  return (
                    <div
                      key={field.key}
                      className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-950/70"
                    >
                      <span className="block text-[11px] text-slate-500">{field.label}</span>
                      <span className="text-xs font-semibold">{display}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* História e Anotações */}
            {item.story && (
              <div>
                <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  História & Curiosidades
                </h3>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {item.story}
                </p>
              </div>
            )}

            {item.notes && (
              <div className="rounded-xl border border-slate-200 p-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <strong>Anotações:</strong> {item.notes}
              </div>
            )}

            {item.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <Tag className="h-3 w-3" />
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Rodapé de Ações */}
          <footer className="flex items-center justify-between gap-2 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
              >
                <Trash2 className="h-4 w-4" />
                Excluir
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700"
              >
                <Share2 className="h-4 w-4" />
                Compartilhar
              </button>
            </div>

            <button
              type="button"
              onClick={() => onEdit(item)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              <Edit3 className="h-4 w-4" />
              Editar Ficha
            </button>
          </footer>
        </div>
      </div>

      {/* Lightbox de Zoom */}
      {zoomOpen && activePhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2.5 text-white"
            aria-label="Fechar zoom"
          >
            <X className="h-5 w-5" />
          </button>
          <BlobImage
            blob={activePhoto.blob}
            alt={item.title}
            className="max-h-[90vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </>
  );
}
