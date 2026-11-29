import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Edit3, Plus, Trash2 } from 'lucide-react';
import { getTemplateById } from '../../core/domain/templates';
import type { Collection } from '../../core/domain/types';
import { db } from '../../core/storage/db';
import { collectionRepo } from '../../core/storage/collectionRepository';
import { TemplateIcon } from '../../components/ui/TemplateIcon';
import { useToast } from '../../app/providers/ToastContext';
import { CollectionFormModal } from './CollectionFormModal';

interface CollectionsViewProps {
  activeCollectionId: string | null;
  enableUniversalTemplates: boolean;
  onSelectCollection: (collectionId: string) => void;
}

export function CollectionsView({
  activeCollectionId,
  enableUniversalTemplates,
  onSelectCollection
}: CollectionsViewProps) {
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Collection | null>(null);

  const data = useLiveQuery(async () => {
    const collections = await collectionRepo.listCollections();
    const allItems = (await db.items.toArray()).filter((i) => !i.deletedAt);
    const counts = new Map<string, number>();
    for (const item of allItems) {
      counts.set(item.collectionId, (counts.get(item.collectionId) ?? 0) + 1);
    }
    return { collections, counts };
  }, []);

  const collections = data?.collections ?? [];
  const counts = data?.counts ?? new Map<string, number>();

  const handleDelete = async (col: Collection) => {
    if (!window.confirm(`Excluir a coleção "${col.name}" e todos os seus itens?`)) return;
    await collectionRepo.deleteCollection(col.id);
    showToast(`Coleção "${col.name}" removida.`, 'info');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Minhas Coleções</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {enableUniversalTemplates
              ? 'Modo Multi-Coleção ativo: gerencie garagens e outros acervos no mesmo app.'
              : 'Organize diferentes garagens por escala, marca ou tema (ative outros tipos em Ajustes).'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
        >
          <Plus className="h-4 w-4" />
          Nova
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {collections.map((col) => {
          const tpl = getTemplateById(col.templateId);
          const isActive = col.id === activeCollectionId;
          const total = counts.get(col.id) ?? 0;

          return (
            <div
              key={col.id}
              onClick={() => onSelectCollection(col.id)}
              className={`cursor-pointer rounded-2xl border p-4 transition ${
                isActive
                  ? 'border-amber-500 bg-amber-500/5 ring-1 ring-amber-500/30'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-sm"
                    style={{ backgroundColor: tpl.accentColor }}
                  >
                    <TemplateIcon name={tpl.iconName} className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-bold">{col.name}</h3>
                      {isActive && <CheckCircle2 className="h-4 w-4 text-amber-500" />}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {tpl.name} • {total} {total === 1 ? tpl.itemSingular : tpl.itemPlural}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(col);
                      setModalOpen(true);
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    aria-label="Editar coleção"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  {collections.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDelete(col)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                      aria-label="Excluir coleção"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {col.description && (
                <p className="mt-3 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                  {col.description}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <CollectionFormModal
        key={editing?.id ?? (modalOpen ? 'new' : 'closed')}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        enableUniversalTemplates={enableUniversalTemplates}
        editingCollection={editing}
        onSaved={(saved) => onSelectCollection(saved.id)}
      />
    </div>
  );
}
