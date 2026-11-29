import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { getAvailableTemplates, getTemplateById } from '../../core/domain/templates';
import type { Collection, CollectionTemplateId, FieldDefinition } from '../../core/domain/types';
import { collectionRepo } from '../../core/storage/collectionRepository';
import { TemplateIcon } from '../../components/ui/TemplateIcon';
import { useToast } from '../../app/providers/ToastContext';

interface CollectionFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  enableUniversalTemplates: boolean;
  editingCollection?: Collection | null;
  onSaved: (collection: Collection) => void;
}

export function CollectionFormModal({
  isOpen,
  onClose,
  enableUniversalTemplates,
  editingCollection,
  onSaved
}: CollectionFormModalProps) {
  const { showToast } = useToast();
  const availableTemplates = getAvailableTemplates(enableUniversalTemplates);

  const [templateId, setTemplateId] = useState<CollectionTemplateId>(
    editingCollection?.templateId ?? 'diecast'
  );
  const [name, setName] = useState(editingCollection?.name ?? '');
  const [description, setDescription] = useState(editingCollection?.description ?? '');
  const [categoriesText, setCategoriesText] = useState(
    (editingCollection?.categories ?? getTemplateById('diecast').defaultCategories).join(', ')
  );
  const [customFields, setCustomFields] = useState<FieldDefinition[]>(
    editingCollection?.customFields ?? []
  );
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<FieldDefinition['type']>('text');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSelectTemplate = (id: CollectionTemplateId) => {
    setTemplateId(id);
    if (!editingCollection) {
      const tpl = getTemplateById(id);
      setCategoriesText(tpl.defaultCategories.join(', '));
      if (!name.trim()) {
        setName(id === 'diecast' ? 'Nova Garagem' : `Minha Coleção de ${tpl.shortName}`);
      }
    }
  };

  const handleAddCustomField = () => {
    const label = newFieldLabel.trim();
    if (label.length < 2) return;
    const key = label
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');

    if (!key || customFields.some((f) => f.key === key)) {
      showToast('Já existe um campo com esse nome.', 'error');
      return;
    }

    setCustomFields((prev) => [
      ...prev,
      { key, label, type: newFieldType, showInCard: true, filterable: false }
    ]);
    setNewFieldLabel('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const categories = categoriesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const saved = editingCollection
        ? await collectionRepo.updateCollection(editingCollection.id, {
            name,
            description,
            templateId,
            categories: categories.length > 0 ? categories : ['Geral'],
            customFields
          })
        : await collectionRepo.createCollection({
            name,
            description,
            templateId,
            categories: categories.length > 0 ? categories : ['Geral'],
            customFields
          });

      showToast(editingCollection ? 'Coleção atualizada!' : 'Coleção criada com sucesso!', 'success');
      onSaved(saved);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao salvar coleção.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold">
            {editingCollection ? 'Editar Coleção' : 'Nova Coleção'}
          </h2>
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
          {!editingCollection && availableTemplates.length > 1 && (
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Tipo de Coleção (Template)
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {availableTemplates.map((tpl) => {
                  const selected = templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl.id)}
                      className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-semibold transition ${
                        selected
                          ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                      }`}
                    >
                      <TemplateIcon name={tpl.iconName} className="h-4 w-4 shrink-0" />
                      <span className="truncate">{tpl.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Nome da Coleção
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Garagem Hot Wheels 1:64"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Descrição (opcional)
            </label>
            <textarea
              rows={2}
              maxLength={240}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex.: Réplicas clássicas e esportivos da minha estante"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Categorias (separadas por vírgula)
            </label>
            <input
              type="text"
              value={categoriesText}
              onChange={(e) => setCategoriesText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Campos Personalizados Extras (Opcional)
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={newFieldLabel}
                onChange={(e) => setNewFieldLabel(e.target.value)}
                placeholder="Ex.: Número na Prateleira"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-950"
              />
              <select
                value={newFieldType}
                onChange={(e) => setNewFieldType(e.target.value as FieldDefinition['type'])}
                className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="text">Texto</option>
                <option value="number">Número</option>
                <option value="year">Ano</option>
                <option value="boolean">Sim/Não</option>
              </select>
              <button
                type="button"
                onClick={handleAddCustomField}
                className="flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white dark:bg-slate-100 dark:text-slate-900"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            {customFields.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {customFields.map((field) => (
                  <span
                    key={field.key}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium dark:bg-slate-800"
                  >
                    {field.label}
                    <button
                      type="button"
                      onClick={() =>
                        setCustomFields((prev) => prev.filter((f) => f.key !== field.key))
                      }
                      className="text-rose-500 hover:text-rose-400"
                      aria-label={`Remover campo ${field.label}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
              {saving ? 'Salvando...' : editingCollection ? 'Salvar Alterações' : 'Criar Coleção'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
