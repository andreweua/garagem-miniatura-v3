import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, X } from 'lucide-react';
import { dataUrlToBlob } from '../../core/storage/imageService';

interface CameraStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (blob: Blob) => void;
  title?: string;
}

export function CameraStudioModal({
  isOpen,
  onClose,
  onCapture,
  title = 'Estúdio Fotográfico 4:3'
}: CameraStudioModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [flashing, setFlashing] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setErrorMessage(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Câmera indisponível neste navegador ou conexão sem HTTPS.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1600 },
          height: { ideal: 1200 }
        },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err) {
      const e = err as { name?: string; message?: string };
      setErrorMessage(
        e.name === 'NotAllowedError'
          ? 'Permissão de câmera negada. Libere o acesso nas configurações do aparelho.'
          : e.message || 'Não foi possível iniciar a câmera.'
      );
    }
  }, [facingMode, stopCamera]);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }
    startCamera();
    return () => stopCamera();
  }, [isOpen, startCamera, stopCamera]);

  if (!isOpen) return null;

  const handleCapture = async () => {
    const video = videoRef.current;
    if (!video) return;
    setFlashing(true);
    window.setTimeout(() => setFlashing(false), 180);

    const vw = video.videoWidth || 1280;
    const vh = video.videoHeight || 960;
    let cropW = vw;
    let cropH = vw * (3 / 4);
    if (cropH > vh) {
      cropH = vh;
      cropW = vh * (4 / 3);
    }
    const sx = (vw - cropW) / 2;
    const sy = (vh - cropH) / 2;

    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 960;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, 1280, 960);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    const blob = await dataUrlToBlob(dataUrl);
    stopCamera();
    onCapture(blob);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white safe-top safe-bottom">
      <header className="flex items-center justify-between px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          <p className="text-xs text-slate-400">Alinhe o item dentro das guias 4:3</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-white/10 p-2 hover:bg-white/20"
          aria-label="Fechar câmera"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-slate-950 px-3">
        {errorMessage ? (
          <div className="max-w-sm rounded-2xl border border-rose-500/30 bg-rose-950/50 p-5 text-center text-sm text-rose-100">
            <p className="mb-3">{errorMessage}</p>
            <button
              type="button"
              onClick={startCamera}
              className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-slate-950"
            >
              Tentar novamente
            </button>
          </div>
        ) : (
          <div className="relative aspect-[4/3] w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-black">
            <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
            {/* Guias de enquadramento 4:3 */}
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute inset-[10%] rounded-xl border border-amber-400/60" />
              <div className="absolute inset-x-[10%] bottom-[22%] border-t border-dashed border-amber-400/80" />
              <div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/70" />
            </div>
            {flashing && <div className="pointer-events-none absolute inset-0 bg-white/80" />}
          </div>
        )}
      </div>

      <footer className="flex items-center justify-center gap-8 px-6 py-5">
        <button
          type="button"
          onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          aria-label="Inverter câmera"
        >
          <RefreshCw className="h-5 w-5" />
        </button>

        <button
          type="button"
          disabled={Boolean(errorMessage)}
          onClick={handleCapture}
          className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-amber-500 text-slate-950 shadow-lg transition active:scale-95 disabled:opacity-40"
          aria-label="Capturar foto"
        >
          <Camera className="h-7 w-7" />
        </button>

        <div className="h-12 w-12" />
      </footer>
    </div>
  );
}
