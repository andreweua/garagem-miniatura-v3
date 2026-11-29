import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Share } from '@capacitor/share';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { dataUrlToBlob } from '../storage/imageService';

export const isNativePlatform = (): boolean => Capacitor.isNativePlatform();
export const getPlatformName = (): 'android' | 'ios' | 'web' => {
  const p = Capacitor.getPlatform();
  if (p === 'android' || p === 'ios') return p;
  return 'web';
};

export async function configureNativeChrome(isDark: boolean): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });
    if (getPlatformName() === 'android') {
      await StatusBar.setBackgroundColor({ color: isDark ? '#020617' : '#f8fafc' });
    }
  } catch {
    // Ignora caso o plugin não esteja disponível no ambiente
  }
}

export async function hideNativeSplash(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await SplashScreen.hide();
  } catch {
    // Ignora
  }
}

export function registerHardwareBackButton(handler: () => boolean): () => void {
  if (!isNativePlatform()) return () => {};
  let removed = false;
  let listenerHandle: { remove: () => Promise<void> } | null = null;

  CapacitorApp.addListener('backButton', ({ canGoBack }) => {
    const handled = handler();
    if (handled) return;
    if (canGoBack) {
      window.history.back();
    } else {
      CapacitorApp.exitApp();
    }
  }).then((h) => {
    if (removed) {
      h.remove().catch(() => {});
    } else {
      listenerHandle = h;
    }
  });

  return () => {
    removed = true;
    listenerHandle?.remove().catch(() => {});
  };
}

export async function exitApplication(): Promise<'native-exited' | 'web-closed'> {
  if (isNativePlatform()) {
    try {
      await CapacitorApp.exitApp();
      return 'native-exited';
    } catch {
      // fallback
    }
  }
  try {
    window.close();
  } catch {
    // Navegadores bloqueiam window.close() em abas abertas manualmente
  }
  return 'web-closed';
}

export async function captureNativePhoto(source: 'camera' | 'gallery'): Promise<Blob | null> {
  if (!isNativePlatform()) return null;
  const photo = await Camera.getPhoto({
    quality: 88,
    allowEditing: false,
    resultType: CameraResultType.DataUrl,
    source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos,
    width: 1440
  });

  if (!photo.dataUrl) return null;
  return dataUrlToBlob(photo.dataUrl);
}

export async function shareItemText(title: string, text: string): Promise<boolean> {
  try {
    if (isNativePlatform()) {
      await Share.share({ title, text, dialogTitle: 'Compartilhar item' });
      return true;
    }
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({ title, text });
      return true;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(`${title}\n\n${text}`);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
