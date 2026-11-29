import React, { useRef, useState } from 'react';
import { ArrowRight, Car, FolderArchive, Layers, ShieldCheck, Sparkles, Upload } from 'lucide-react';
import { FLAVOR_CONFIG } from '../../core/domain/flavor';
import {
  importBackupZip,
  importLegacyV2Json,
  seedDemoDiecastCollection
} from '../../core/storage/backupService';
import { collectionRepo } from '../../core/storage/collectionRepository';
import { useToast } from '../../app/providers/ToastContext';

interface OnboardingViewProps {
  onComplete: () => void;
}

export function OnboardingView({ onComplete }: OnboardingViewProps) {
  const { showToast } = useToast();
  const [garageName, setGarageName] = useState(FLAVOR_CONFIG.defaultCollectionName);
  const [busy, setBusy] = useState(false);
  const zipInputRef = useRef<HTMLInputElement | null>(null);
  const legacyInputRef = useRef<HTMLInputElement | null>(null);

  const handleCreateOwn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await collectionRepo.createCollection({
        templateId: FLAVOR_CONFIG.defaultTemplateId,
        name: garageName.trim() || FLAVOR_CONFIG.defaultCollectionName,
        description: 'Catálogo pessoal de miniaturas automotivas.'
      });
      showToast('Sua garagem foi criada! Cadastre sua primeira miniatura.', 'success');
      onComplete();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao criar coleção.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedDemo = async () => {
    setBusy(true);
    try {
      await seedDemoDiecastCollection();
      showToast('Garagem de exemplo criada com 4 miniaturas demonstrativas.', 'success');
      onComplete();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao criar exemplo.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleZipImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const res = await importBackupZip(file);
      showToast(
        `Backup restaurado: ${res.collectionsImported} coleção(ões), ${res.itemsImported} itens e ${res.photosImported} fotos.`,
        'success'
      );
      onComplete();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Falha ao importar backup.', 'error');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleLegacyImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const res = await importLegacyV2Json(text);
      showToast(
        `Migração v2.9 concluída: ${res.itemsImported} miniaturas e ${res.photosImported} fotos importadas.`,
        'success'
      );
      onComplete();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'JSON legado inválido.', 'error');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-4 py-10 text-slate-100">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-400/30">
            <Car className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {FLAVOR_CONFIG.appName}
          </h1>
          <p className="mt-2 text-sm text-slate-400">{FLAVOR_CONFIG.tagline}</p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <ShieldCheck className="mx-auto mb-1.5 h-4 w-4 text-emerald-400" />
            <span className="text-slate-300">Seus dados, 100% privados</span>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <Layers className="mx-auto mb-1.5 h-4 w-4 text-amber-400" />
            <span className="text-slate-300">Offline-first + Nuvem opcional</span>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <Sparkles className="mx-auto mb-1.5 h-4 w-4 text-sky-400" />
            <span className="text-slate-300">Motor multi-coleção</span>
          </div>
        </div>

        <form
          onSubmit={handleCreateOwn}
          className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-2xl"
        >
          <div>
            <label htmlFor="garage-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Nome da sua primeira garagem
            </label>
            <input
              id="garage-name"
              type="text"
              value={garageName}
              onChange={(e) => setGarageName(e.target.value)}
              placeholder="Ex.: Minha Garagem 1:64"
              required
              minLength={2}
              maxLength={60}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            Começar minha coleção
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={handleSeedDemo}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/60 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4 text-amber-400" />
            Explorar com 4 miniaturas de exemplo
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => zipInputRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/40 px-3 py-2.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              <FolderArchive className="h-4 w-4 text-sky-400" />
              Restaurar Backup (.zip)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => legacyInputRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/40 px-3 py-2.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              <Upload className="h-4 w-4 text-emerald-400" />
              Migrar JSON v2.9
            </button>
          </div>

          <input ref={zipInputRef} type="file" accept=".zip" className="hidden" onChange={handleZipImport} />
          <input ref={legacyInputRef} type="file" accept=".json" className="hidden" onChange={handleLegacyImport} />
        </div>

        <p className="text-center text-[11px] text-slate-500">{FLAVOR_CONFIG.developerSignature}</p>
      </div>
    </div>
  );
}
