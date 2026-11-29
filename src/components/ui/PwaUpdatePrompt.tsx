import { RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { isNativePlatform } from '../../core/native/capacitorBridge';

/**
 * Notificador discreto de atualização EXCLUSIVO para a versão Web/PWA.
 * Nunca exibe download de APK externo no Android (conformidade Google Play Store).
 */
export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker
  } = useRegisterSW();

  if (isNativePlatform() || !needRefresh) {
    return null;
  }

  return (
    <div className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-slate-900/95 px-4 py-3 text-sm text-white shadow-2xl backdrop-blur">
      <div className="flex items-center gap-2.5">
        <RefreshCw className="h-4 w-4 text-amber-400" />
        <span>Nova versão do PWA disponível.</span>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => updateServiceWorker(true)}
          className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
        >
          Atualizar
        </button>
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Dispensar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
