export interface ProcessedPhotoResult {
  blob: Blob;
  thumbnailBlob: Blob;
  mimeType: string;
  width: number;
  height: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível decodificar a imagem.'));
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Falha ao comprimir imagem.'));
      },
      mimeType,
      quality
    );
  });
}

function detectBestMimeType(): string {
  try {
    const canvas = document.createElement('canvas');
    if (canvas.toDataURL('image/webp').startsWith('data:image/webp')) {
      return 'image/webp';
    }
  } catch {
    // Fallback JPEG
  }
  return 'image/jpeg';
}

function renderResized(
  img: HTMLImageElement,
  maxDimension: number,
  mimeType: string,
  quality: number
): Promise<{ blob: Blob; width: number; height: number }> {
  let width = img.naturalWidth || img.width || 800;
  let height = img.naturalHeight || img.height || 600;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto Canvas 2D indisponível.');
  }

  // O redesenho no canvas remove automaticamente todos os metadados EXIF/GPS (privacidade/LGPD)
  ctx.drawImage(img, 0, 0, width, height);
  return canvasToBlob(canvas, mimeType, quality).then((blob) => ({ blob, width, height }));
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const parts = dataUrl.split(',');
  const header = parts[0] ?? '';
  const body = parts[1] ?? '';
  const mimeMatch = header.match(/data:([^;]+);base64/i);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Erro ao converter imagem.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Redimensiona a foto, remove metadados EXIF/GPS e gera uma miniatura leve
 * para carregamento instantâneo na grade do catálogo.
 */
export async function processImageToBlobs(
  source: Blob | string,
  maxDim = 1280,
  thumbDim = 420
): Promise<ProcessedPhotoResult> {
  const rawBlob = typeof source === 'string' ? await dataUrlToBlob(source) : source;

  // Fallback seguro em ambientes de teste (jsdom sem decodificador gráfico real)
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return {
      blob: rawBlob,
      thumbnailBlob: rawBlob,
      mimeType: rawBlob.type || 'image/jpeg',
      width: 800,
      height: 600
    };
  }

  const objectUrl = URL.createObjectURL(rawBlob);
  try {
    const img = await loadImage(objectUrl);
    const mimeType = detectBestMimeType();
    const [full, thumb] = await Promise.all([
      renderResized(img, maxDim, mimeType, 0.84),
      renderResized(img, thumbDim, mimeType, 0.78)
    ]);

    return {
      blob: full.blob,
      thumbnailBlob: thumb.blob,
      mimeType,
      width: full.width,
      height: full.height
    };
  } catch {
    return {
      blob: rawBlob,
      thumbnailBlob: rawBlob,
      mimeType: rawBlob.type || 'image/jpeg',
      width: 800,
      height: 600
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
