import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  Car,
  Cloud,
  FolderKanban,
  LayoutGrid,
  LogIn,
  LogOut,
  Plus,
  Settings as SettingsIcon
} from 'lucide-react';
import { FLAVOR_CONFIG } from './core/domain/flavor';
import { getTemplateById } from './core/domain/templates';
import type { CollectionItem } from './core/domain/types';
import {
  configureNativeChrome,
  exitApplication,
  hideNativeSplash,
  isNativePlatform,
  registerHardwareBackButton
} from './core/native/capacitorBridge';
import { collectionRepo } from './core/storage/collectionRepository';
import { db, DEFAULT_APP_SETTINGS, ensureAppSettings } from './core/storage/db';
import { AuthProvider, useAuth } from './app/providers/AuthContext';
import { ToastProvider } from './app/providers/ToastContext';
import { PwaUpdatePrompt } from './components/ui/PwaUpdatePrompt';
import { TemplateIcon } from './components/ui/TemplateIcon';
import { OnboardingView } from './features/onboarding/OnboardingView';
import { CatalogView } from './features/items/CatalogView';
import { ItemDetailModal } from './features/items/ItemDetailModal';
import { ItemFormModal } from './features/items/ItemFormModal';
import { CollectionsView } from './features/collections/CollectionsView';
import { AnalyticsView } from './features/analytics/AnalyticsView';
import { SettingsView } from './features/settings/SettingsView';

type TabKey = 'catalog' | 'collections' | 'analytics' | 'settings';

function MainShell() {
  const { user, syncing, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('catalog');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CollectionItem | null>(null);
  const [exitedWebSession, setExitedWebSession] = useState(false);
  const [ready, setReady] = useState(false);
  const [dbFallbackReady, setDbFallbackReady] = useState(false);

  const settings = useLiveQuery(() => db.settings.get('app'), []) ?? DEFAULT_APP_SETTINGS;
  const collectionsQuery = useLiveQuery(() => collectionRepo.listCollections(), []);
  const collections = collectionsQuery ?? (dbFallbackReady ? [] : undefined);

  const activeCollection =
    collections?.find((c) => c.id === settings.activeCollectionId) ?? collections?.[0] ?? null;

  const selectedItem = useLiveQuery(
    () => (selectedItemId ? collectionRepo.getItem(selectedItemId) : Promise.resolve(undefined)),
    [selectedItemId]
  );

  const editingPhotos = useLiveQuery(
    () => (editingItem ? collectionRepo.listPhotos(editingItem.id) : Promise.resolve([])),
    [editingItem?.id]
  );

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) {
        setReady(true);
        setDbFallbackReady(true);
        hideNativeSplash();
      }
    }, 2500);

    ensureAppSettings()
      .catch(() => {
        // Segue com configurações padrão se o armazenamento demorar
      })
      .finally(() => {
        if (active) {
          setReady(true);
          hideNativeSplash();
        }
      });
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  // Sincroniza tema claro/escuro com DOM e StatusBar nativo Android/iOS
  useEffect(() => {
    const isDark =
      settings.theme === 'dark' ||
      (settings.theme === 'system' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches);

    document.documentElement.classList.toggle('dark', isDark);
    configureNativeChrome(isDark);
  }, [settings.theme]);

  // Botão Voltar físico do Android: fecha modais ou retorna à aba principal
  useEffect(() => {
    return registerHardwareBackButton(() => {
      if (formOpen) {
        setFormOpen(false);
        return true;
      }
      if (selectedItemId) {
        setSelectedItemId(null);
        return true;
      }
      if (activeTab !== 'catalog') {
        setActiveTab('catalog');
        return true;
      }
      return false;
    });
  }, [formOpen, selectedItemId, activeTab]);

  if (!ready || collections === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-400">
        Carregando acervo...
      </div>
    );
  }

  if (!settings.onboardingCompleted && collections.length === 0) {
    return <OnboardingView onComplete={() => setActiveTab('catalog')} />;
  }

  const handleExitApp = async () => {
    const msg = isNativePlatform()
      ? 'Deseja sair do aplicativo? Todos os seus itens e fotos já estão salvos com segurança.'
      : 'Deseja sair do aplicativo? Todos os seus itens e fotos locais permanecem salvos com segurança.';
    if (!window.confirm(msg)) return;

    if (user) {
      await signOut().catch(() => {});
    }
    const result = await exitApplication();
    if (result === 'web-closed') {
      setExitedWebSession(true);
    }
  };

  if (exitedWebSession) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 text-center text-slate-100">
        <div className="w-full max-w-sm space-y-5 rounded-3xl border border-slate-800 bg-slate-900 p-7 shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
            <LogOut className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold">Você saiu do {FLAVOR_CONFIG.appName}</h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Suas coleções e fotos permanecem salvas com segurança neste dispositivo. Você já pode fechar esta aba ou entrar novamente abaixo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setExitedWebSession(false);
              setActiveTab('catalog');
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <LogIn className="h-4 w-4" />
            Entrar novamente
          </button>
        </div>
      </div>
    );
  }

  const activeTemplate = activeCollection ? getTemplateById(activeCollection.templateId) : null;

  const handleSelectCollection = async (collectionId: string) => {
    await collectionRepo.updateSettings({ activeCollectionId: collectionId });
    setActiveTab('catalog');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <PwaUpdatePrompt />

      {/* Cabeçalho fixo */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md safe-top dark:border-slate-800/80 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => setActiveTab('collections')}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
              style={{ backgroundColor: activeTemplate?.accentColor ?? '#f59e0b' }}
            >
              {activeTemplate ? (
                <TemplateIcon name={activeTemplate.iconName} className="h-5 w-5" />
              ) : (
                <Car className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold leading-tight">
                {activeCollection?.name ?? FLAVOR_CONFIG.appName}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {activeTemplate?.name ?? FLAVOR_CONFIG.appName}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400"
                title="Sincronização em nuvem conectada"
              >
                <Cloud className={`h-3.5 w-3.5 ${syncing ? 'animate-pulse' : ''}`} />
                <span className="hidden sm:inline">{syncing ? 'Sincronizando' : 'Nuvem'}</span>
              </button>
            )}

            {activeCollection && (
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setFormOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 shadow-sm hover:bg-amber-400"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Adicionar</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExitApp}
              title="Sair do aplicativo"
              aria-label="Sair do aplicativo"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-500 dark:border-slate-800 dark:text-slate-300"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-5 sm:pb-10">
        {activeTab === 'catalog' && activeCollection && (
          <CatalogView
            collection={activeCollection}
            onAddItem={() => {
              setEditingItem(null);
              setFormOpen(true);
            }}
            onSelectItem={(item) => setSelectedItemId(item.id)}
          />
        )}

        {activeTab === 'collections' && (
          <CollectionsView
            activeCollectionId={activeCollection?.id ?? null}
            enableUniversalTemplates={settings.enableUniversalTemplates}
            onSelectCollection={handleSelectCollection}
          />
        )}

        {activeTab === 'analytics' && activeCollection && (
          <AnalyticsView collection={activeCollection} currency={settings.currency} />
        )}

        {activeTab === 'settings' && <SettingsView settings={settings} onExitApp={handleExitApp} />}
      </main>

      {/* Navegação Inferior Nativa */}
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md safe-bottom dark:border-slate-800 dark:bg-slate-950/95"
      >
        <div className="mx-auto grid max-w-xl grid-cols-4">
          {(
            [
              ['catalog', 'Acervo', LayoutGrid],
              ['collections', 'Coleções', FolderKanban],
              ['analytics', 'Estatísticas', BarChart3],
              ['settings', 'Ajustes', SettingsIcon]
            ] as const
          ).map(([key, label, Icon]) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                  active
                    ? 'text-amber-500'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modais */}
      {activeCollection && (
        <>
          <ItemDetailModal
            item={selectedItem ?? null}
            collection={activeCollection}
            onClose={() => setSelectedItemId(null)}
            onEdit={(item) => {
              setSelectedItemId(null);
              setEditingItem(item);
              setFormOpen(true);
            }}
          />

          <ItemFormModal
            key={editingItem?.id ?? (formOpen ? 'new-item' : 'closed')}
            isOpen={formOpen}
            onClose={() => {
              setFormOpen(false);
              setEditingItem(null);
            }}
            collection={activeCollection}
            editingItem={editingItem}
            existingPhotos={editingPhotos ?? []}
            currency={settings.currency}
          />
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <MainShell />
      </AuthProvider>
    </ToastProvider>
  );
}
