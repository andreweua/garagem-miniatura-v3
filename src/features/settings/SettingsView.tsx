import React, { useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  ExternalLink,
  Layers,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  Shield,
  Sun,
  Trash2,
  Upload
} from 'lucide-react';
import pkg from '../../../package.json';
import { FLAVOR_CONFIG } from '../../core/domain/flavor';
import type { AppSettings } from '../../core/domain/types';
import {
  exportFullBackupZip,
  importBackupZip,
  importLegacyV2Json
} from '../../core/storage/backupService';
import { collectionRepo } from '../../core/storage/collectionRepository';
import { isGoogleAuthEnabled } from '../../core/cloud/supabaseClient';
import { useAuth } from '../../app/providers/AuthContext';
import { useToast } from '../../app/providers/ToastContext';

interface SettingsViewProps {
  settings: AppSettings;
  onExitApp: () => void;
}

export function SettingsView({ settings, onExitApp }: SettingsViewProps) {
  const { showToast } = useToast();
  const {
    user,
    syncing,
    isCloudConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signOut,
    triggerSync,
    deleteAccount
  } = useAuth();

  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const zipInputRef = useRef<HTMLInputElement | null>(null);
  const legacyInputRef = useRef<HTMLInputElement | null>(null);

  const handleThemeChange = async (theme: AppSettings['theme']) => {
    await collectionRepo.updateSettings({ theme });
  };

  const handleUniversalToggle = async () => {
    const next = !settings.enableUniversalTemplates;
    await collectionRepo.updateSettings({ enableUniversalTemplates: next });
    showToast(
      next
        ? 'Motor Multi-Coleção ativado! Agora você pode criar coleções de Flores & Plantas, Orquídeas, Moedas, Vinis, Action Figures, Livros e mais.'
        : 'Modo focado em Miniaturas Automotivas ativado.',
      'info'
    );
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (authMode === 'login') {
        await signInWithEmail(email, password);
        showToast('Login realizado com sucesso!', 'success');
      } else {
        await signUpWithEmail(email, password);
        showToast('Conta criada! Verifique seu e-mail se a confirmação estiver ativa.', 'success');
      }
      setPassword('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro na autenticação.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSync = async () => {
    try {
      const report = await triggerSync();
      showToast(
        `Sincronizado! Enviados: ${report.pushedItems} itens / ${report.pushedPhotos} fotos. Recebidos: ${report.pulledItems} itens.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Falha na sincronização.', 'error');
    }
  };

  const handleDeleteCloudAccount = async () => {
    const confirmed = window.confirm(
      'ATENÇÃO: Isso excluirá permanentemente sua conta e TODOS os dados e fotos salvos na nuvem. Seus dados locais no aparelho só serão removidos se você desinstalar o app. Deseja continuar?'
    );
    if (!confirmed) return;
    try {
      await deleteAccount();
      showToast('Sua conta e dados na nuvem foram excluídos permanentemente.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Falha ao excluir conta.', 'error');
    }
  };

  const handleExportZip = async () => {
    setBusy(true);
    try {
      const blob = await exportFullBackupZip();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `garagem-miniatura-backup-${new Date().toISOString().slice(0, 10)}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup completo (.zip) exportado com sucesso!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao exportar backup.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleImportZip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const res = await importBackupZip(file);
      showToast(
        `Backup importado: ${res.collectionsImported} coleção(ões), ${res.itemsImported} itens e ${res.photosImported} fotos.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Arquivo .zip inválido.', 'error');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleImportLegacy = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const res = await importLegacyV2Json(text);
      showToast(
        `Migração v2.9 concluída: ${res.itemsImported} miniaturas e ${res.photosImported} fotos.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao migrar JSON v2.9.', 'error');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold">Ajustes & Conta</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Aparência, sincronização em nuvem, backups portáteis e privacidade.
        </p>
      </div>

      {/* Aparência e Motor Multi-Coleção */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold">Tema Visual</h3>
            <p className="text-xs text-slate-500">Escolha entre modo claro, escuro ou do sistema.</p>
          </div>
          <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                ['light', 'Claro', Sun],
                ['dark', 'Escuro', Moon]
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                onClick={() => handleThemeChange(value)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  settings.theme === value
                    ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-950 dark:text-amber-400'
                    : 'text-slate-500'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <hr className="border-slate-200 dark:border-slate-800" />

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Layers className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
            <div>
              <h3 className="text-sm font-bold">Habilitar Outros Tipos de Coleção</h3>
              <p className="text-xs text-slate-500">
                Desbloqueia templates de Flores &amp; Plantas, Orquídeas, Moedas, Vinis, Action Figures, Livros, Relógios e Coleção Personalizada além de Miniaturas Automotivas.
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.enableUniversalTemplates}
            onClick={handleUniversalToggle}
            className={`relative h-6 w-11 shrink-0 rounded-full transition ${
              settings.enableUniversalTemplates ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow transition ${
                settings.enableUniversalTemplates ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Nuvem Multi-Usuário (Supabase) */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          {isCloudConfigured ? (
            <Cloud className="h-5 w-5 text-sky-500" />
          ) : (
            <CloudOff className="h-5 w-5 text-slate-400" />
          )}
          <div>
            <h3 className="text-sm font-bold">Nuvem Multi-Usuário (Supabase)</h3>
            <p className="text-xs text-slate-500">
              {isCloudConfigured
                ? 'Sincronize suas coleções e fotos com segurança entre dispositivos.'
                : 'Modo 100% Local-First ativo. Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para habilitar login e sincronização na nuvem.'}
            </p>
          </div>
        </div>

        {isCloudConfigured && user ? (
          <div className="space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-950/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs text-slate-500">Conectado como</p>
                <p className="text-sm font-bold">{user.email}</p>
                {settings.lastSyncedAt && (
                  <p className="text-[11px] text-slate-500">
                    Última sincronização: {new Date(settings.lastSyncedAt).toLocaleString('pt-BR')}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={syncing}
                  onClick={handleSync}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-400 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  {syncing ? 'Sincronizando...' : 'Sincronizar'}
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sair
                </button>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <button
                type="button"
                disabled={syncing}
                onClick={handleDeleteCloudAccount}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-500 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Excluir minha conta e todos os dados na nuvem
              </button>
            </div>
          </div>
        ) : isCloudConfigured ? (
          <form onSubmit={handleAuthSubmit} className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Seu e-mail"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Senha (mín. 6 caracteres)"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                <LogIn className="h-4 w-4" />
                {authMode === 'login' ? 'Entrar com E-mail' : 'Criar Conta'}
              </button>
              {isGoogleAuthEnabled && (
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold dark:border-slate-700"
                >
                  Continuar com Google
                </button>
              )}
              <button
                type="button"
                onClick={() => setAuthMode((m) => (m === 'login' ? 'signup' : 'login'))}
                className="text-xs font-medium text-amber-500 hover:underline"
              >
                {authMode === 'login' ? 'Não tenho conta' : 'Já tenho conta'}
              </button>
            </div>
          </form>
        ) : null}
      </section>

      {/* Backup e Migração */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h3 className="text-sm font-bold">Backup Portátil & Migração v2.9</h3>
          <p className="text-xs text-slate-500">
            Exporte todas as suas coleções e fotos em um único arquivo `.zip` ou migre um JSON da versão 2.9.x.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleExportZip}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white dark:bg-slate-100 dark:text-slate-950"
          >
            <Download className="h-4 w-4" />
            Exportar Backup (.zip)
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => zipInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold dark:border-slate-700"
          >
            <Upload className="h-4 w-4" />
            Importar Backup (.zip)
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => legacyInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 px-3.5 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400"
          >
            <Upload className="h-4 w-4" />
            Migrar JSON da v2.9
          </button>

          <input ref={zipInputRef} type="file" accept=".zip" className="hidden" onChange={handleImportZip} />
          <input ref={legacyInputRef} type="file" accept=".json" className="hidden" onChange={handleImportLegacy} />
        </div>
      </section>

      {/* Privacidade e Sobre */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-emerald-500" />
          <h3 className="text-sm font-bold">Privacidade & Conformidade Play Store</h3>
        </div>
        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Suas fotos passam por remoção automática de metadados EXIF/GPS antes de serem salvas.
          Nenhum dado é enviado a servidores externos sem seu login explícito.
        </p>
        <div className="flex flex-wrap gap-3 text-xs font-semibold">
          <a
            href="./privacy.html"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-amber-500 hover:underline"
          >
            Política de Privacidade
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href="./delete-account.html"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-amber-500 hover:underline"
          >
            Exclusão de Conta e Dados
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <p className="border-t border-slate-200 pt-3 text-[11px] text-slate-500 dark:border-slate-800">
          {FLAVOR_CONFIG.developerSignature} v{pkg.version}
        </p>
      </section>

      {/* Botão explícito Sair do Aplicativo */}
      <section className="rounded-2xl border border-rose-500/25 bg-white p-4 dark:bg-slate-900">
        <button
          type="button"
          onClick={onExitApp}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500/10 px-4 py-3 text-sm font-bold text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-400"
        >
          <LogOut className="h-4 w-4" />
          Sair do Aplicativo
        </button>
      </section>
    </div>
  );
}
