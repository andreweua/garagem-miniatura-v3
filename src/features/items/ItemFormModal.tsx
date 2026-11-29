import React, { useRef, useState } from 'react';
import { Camera, ImagePlus, Star, Trash2, Upload, X } from 'lucide-react';
import { getEffectiveFields, getTemplateById } from '../../core/domain/templates';
import type {
  AttributeValue,
  Collection,
  CollectionItem,
  ItemPhoto,
  ItemStatus
} from '../../core/domain/types';
import { captureNativePhoto, isNativePlatform } from '../../core/native/capacitorBridge';
import { collectionRepo } from '../../core/storage/collectionRepository';
import { BlobImage } from '../../components/ui/BlobImage';
import { useToast } from '../../app/providers/ToastContext';
import { CameraStudioModal } from '../studio/CameraStudioModal';

interface ItemFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  collection: Collection;
  editingItem?: CollectionItem | null;
  existingPhotos?: ItemPhoto[];
  currency: string;
}

export function ItemFormModal({
  isOpen,
  onClose,
  collection,
  editingItem,
  existingPhotos = [],
  currency
}: ItemFormModalProps) {
  const { showToast } = useToast();
  const template = getTemplateById(collection.templateId);
  const fields = getEffectiveFields(collection);

  const [title, setTitle] = useState(editingItem?.title ?? '');
  const [category, setCategory] = useState(
    editingItem?.category ?? collection.categories[0] ?? template.defaultCategories[0] ?? 'Geral'
  );
  const [status, setStatus] = useState<ItemStatus>(editingItem?.status ?? 'owned');
  const [condition, setCondition] = useState(
    editingItem?.condition ?? template.conditionOptions[0] ?? ''
  );
  const [purchasePrice, setPurchasePrice] = useState(
    editingItem?.purchasePrice != null ? String(editingItem.purchasePrice) : ''
  );
  const [estimatedValue, setEstimatedValue] = useState(
    editingItem?.estimatedValue != null ? String(editingItem.estimatedValue) : ''
  );
  const [purchaseLocation, setPurchaseLocation] = useState(editingItem?.purchaseLocation ?? '');
  const [acquiredAt, setAcquiredAt] = useState(editingItem?.acquiredAt ?? '');
  const [rating, setRating] = useState(editingItem?.rating ?? 0);
  const [story, setStory] = useState(editingItem?.story ?? '');
  const [notes, setNotes] = useState(editingItem?.notes ?? '');
  const [tagsText, setTagsText] = useState((editingItem?.tags ?? []).join(', '));
  const [attributes, setAttributes] = useState<Record<string, AttributeValue>>(
    editingItem?.attributes ?? {}
  );
  const [queuedBlobs, setQueuedBlobs] = useState<Blob[]>([]);
  const [studioOpen, setStudioOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const setAttr = (key: string, value: AttributeValue) => {
    setAttributes((prev) => ({ ...prev, [key]: value }));
  };

  const handleNativeCamera = async (source: 'camera' | 'gallery') => {
    try {
      const blob = await captureNativePhoto(source);
      if (blob) setQueuedBlobs((prev) => [...prev, blob]);
    } catch {
      showToast('Captura cancelada ou sem permissão.', 'info');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) {
      setQueuedBlobs((prev) => [...prev, ...files]);
    }
    e.target.value = '';
  };

  const handleDeleteExistingPhoto = async (photoId: string) => {
    await collectionRepo.deletePhoto(photoId);
    showToast('Foto removida.', 'info');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanedAttrs: Record<string, AttributeValue> = {};
      for (const [k, v] of Object.entries(attributes)) {
        if (typeof v === 'string' && !v.trim()) continue;
        cleanedAttrs[k] = typeof v === 'string' ? v.trim() : v;
      }

      // Gera subtítulo resumido automático a partir dos campos de destaque do template
      const cardHighlights = fields
        .filter((f) => f.showInCard && cleanedAttrs[f.key] !== undefined && cleanedAttrs[f.key] !== false)
        .slice(0, 3)
        .map((f) => String(cleanedAttrs[f.key]));

      const finalTitle =
        title.trim() ||
        [cleanedAttrs.marca, cleanedAttrs.modelo].filter(Boolean).join(' ') ||
        'Novo item';

      const parsedPurchase = purchasePrice.trim()
        ? Number.parseFloat(purchasePrice.replace(',', '.'))
        : null;
      const parsedEstimated = estimatedValue.trim()
        ? Number.parseFloat(estimatedValue.replace(',', '.'))
        : null;

      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        collectionId: collection.id,
        title: finalTitle,
        subtitle: cardHighlights.join(' • '),
        category,
        status,
        condition,
        purchasePrice: parsedPurchase !== null && Number.isFinite(parsedPurchase) ? parsedPurchase : null,
        estimatedValue: parsedEstimated !== null && Number.isFinite(parsedEstimated) ? parsedEstimated : null,
        currency,
        purchaseLocation,
        acquiredAt,
        rating,
        story,
        notes,
        tags,
        attributes: cleanedAttrs
      };

      const saved = editingItem
        ? await collectionRepo.updateItem(editingItem.id, payload)
        : await collectionRepo.createItem(payload);

      for (let i = 0; i < queuedBlobs.length; i++) {
        await collectionRepo.addPhoto(saved.id, queuedBlobs[i], i === 0 && existingPhotos.length === 0);
      }

      showToast(editingItem ? 'Item atualizado!' : 'Item adicionado à coleção!', 'success');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Verifique os campos preenchidos.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4">
        <div className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl">
          <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold">
                {editingItem ? `Editar ${template.itemSingular}` : `Nova ${template.itemSingular}`}
              </h2>
              <p className="text-xs text-slate-500">{collection.name}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto p-5">
            {/* Fotos */}
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Fotos (sem metadados EXIF/GPS)
              </label>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setStudioOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  <Camera className="h-4 w-4" />
                  Estúdio 4:3
                </button>
                {isNativePlatform() && (
                  <button
                    type="button"
                    onClick={() => handleNativeCamera('camera')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700"
                  >
                    <ImagePlus className="h-4 w-4" />
                    Câmera Nativa
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    isNativePlatform()
                      ? handleNativeCamera('gallery')
                      : fileInputRef.current?.click()
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700"
                >
                  <Upload className="h-4 w-4" />
                  Galeria
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>

              {(existingPhotos.length > 0 || queuedBlobs.length > 0) && (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {existingPhotos.map((photo) => (
                    <div
                      key={photo.id}
                      className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
                    >
                      <BlobImage blob={photo.thumbnailBlob} alt="Foto salva" />
                      <button
                        type="button"
                        onClick={() => handleDeleteExistingPhoto(photo.id)}
                        className="absolute right-1.5 top-1.5 rounded-lg bg-black/70 p-1 text-white hover:bg-rose-600"
                        aria-label="Remover foto"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {queuedBlobs.map((blob, idx) => (
                    <div
                      key={idx}
                      className="relative aspect-[4/3] overflow-hidden rounded-xl border-2 border-amber-500/70"
                    >
                      <BlobImage blob={blob} alt="Nova foto" />
                      <button
                        type="button"
                        onClick={() =>
                          setQueuedBlobs((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute right-1.5 top-1.5 rounded-lg bg-black/70 p-1 text-white hover:bg-rose-600"
                        aria-label="Cancelar foto"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Identificação básica */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Título / Nome Principal *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    collection.templateId === 'diecast'
                      ? 'Ex.: Porsche 911 GT3 RS'
                      : collection.templateId === 'orchids'
                        ? 'Ex.: Cattleya labiata Alba'
                        : collection.templateId === 'flowers'
                          ? 'Ex.: Rosa do Deserto Dobrada'
                          : 'Nome do item na coleção'
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Categoria
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  {collection.categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ItemStatus)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="owned">Na Coleção</option>
                  <option value="wishlist">Lista de Desejos (Wishlist)</option>
                  <option value="trade">Disponível para Troca</option>
                  <option value="sold">Vendido / Histórico</option>
                </select>
              </div>
            </div>

            {/* Campos dinâmicos do Template */}
            <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-amber-500">
                Ficha Técnica — {template.name}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {fields.map((field) => {
                  const val = attributes[field.key];
                  if (field.type === 'boolean') {
                    return (
                      <label
                        key={field.key}
                        className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-800 sm:col-span-2"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(val)}
                          onChange={(e) => setAttr(field.key, e.target.checked)}
                          className="h-4 w-4 accent-amber-500"
                        />
                        <span>{field.label}</span>
                      </label>
                    );
                  }

                  if (field.type === 'select' && field.options) {
                    return (
                      <div key={field.key}>
                        <label className="mb-1 block text-xs font-medium text-slate-500">
                          {field.label}
                        </label>
                        <select
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) => setAttr(field.key, e.target.value)}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                          <option value="">Selecionar...</option>
                          {field.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  }

                  return (
                    <div key={field.key}>
                      <label className="mb-1 block text-xs font-medium text-slate-500">
                        {field.label}
                      </label>
                      <input
                        type={field.type === 'number' ? 'number' : 'text'}
                        inputMode={field.type === 'year' || field.type === 'number' ? 'numeric' : 'text'}
                        value={val !== undefined && val !== false ? String(val) : ''}
                        onChange={(e) =>
                          setAttr(
                            field.key,
                            field.type === 'number' && e.target.value
                              ? Number(e.target.value)
                              : e.target.value
                          )
                        }
                        placeholder={field.placeholder}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-950"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Aquisição, Condição e Avaliação */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Condição
                </label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="">Não informada</option>
                  {template.conditionOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Avaliação Pessoal
                </label>
                <div className="flex items-center gap-1 py-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(rating === star ? 0 : star)}
                      className="p-1"
                      aria-label={`${star} estrelas`}
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Valor Pago ({currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  placeholder="0,00"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Valor Estimado Atual ({currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={estimatedValue}
                  onChange={(e) => setEstimatedValue(e.target.value)}
                  placeholder="0,00"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Local / Loja de Aquisição
                </label>
                <input
                  type="text"
                  value={purchaseLocation}
                  onChange={(e) => setPurchaseLocation(e.target.value)}
                  placeholder="Ex.: Feira de Colecionadores, Ri Happy"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Data de Aquisição
                </label>
                <input
                  type="date"
                  value={acquiredAt}
                  onChange={(e) => setAcquiredAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                História & Curiosidades
              </label>
              <textarea
                rows={3}
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Detalhes históricos, memórias de como encontrou esta peça..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Tags (separadas por vírgula)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="Ex.: jdm, raro, caixa-acrílica"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Anotações Rápidas
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex.: Prateleira B2"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium dark:border-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
              >
                {saving ? 'Salvando...' : editingItem ? 'Salvar Alterações' : 'Cadastrar Item'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <CameraStudioModal
        isOpen={studioOpen}
        onClose={() => setStudioOpen(false)}
        onCapture={(blob) => setQueuedBlobs((prev) => [...prev, blob])}
      />
    </>
  );
}
