import { BookOpen, Car, Coins, Disc3, Flower2, FolderKanban, Sparkles, Sprout, Watch } from 'lucide-react';
import type { TemplateIconName } from '../../core/domain/types';

interface TemplateIconProps {
  name: TemplateIconName;
  className?: string;
}

export function TemplateIcon({ name, className = 'h-5 w-5' }: TemplateIconProps) {
  switch (name) {
    case 'Car':
      return <Car className={className} />;
    case 'Sprout':
      return <Sprout className={className} />;
    case 'Flower2':
      return <Flower2 className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'Coins':
      return <Coins className={className} />;
    case 'Disc3':
      return <Disc3 className={className} />;
    case 'BookOpen':
      return <BookOpen className={className} />;
    case 'Watch':
      return <Watch className={className} />;
    default:
      return <FolderKanban className={className} />;
  }
}
