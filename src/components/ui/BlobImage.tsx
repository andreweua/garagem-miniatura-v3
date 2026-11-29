import { useEffect, useState } from 'react';
import type { TemplateIconName } from '../../core/domain/types';
import { TemplateIcon } from './TemplateIcon';

interface BlobImageProps {
  blob?: Blob | null;
  alt: string;
  className?: string;
  fallbackIcon?: TemplateIconName;
  fallbackLabel?: string;
}

export function BlobImage({
  blob,
  alt,
  className = 'h-full w-full object-cover',
  fallbackIcon = 'Car',
  fallbackLabel
}: BlobImageProps) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [blob]);

  if (!url) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200 text-slate-400 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 dark:text-slate-500">
        <TemplateIcon name={fallbackIcon} className="h-9 w-9 opacity-60" />
        {fallbackLabel && <span className="px-3 text-center text-xs font-medium opacity-70">{fallbackLabel}</span>}
      </div>
    );
  }

  return <img src={url} alt={alt} className={className} loading="lazy" />;
}
