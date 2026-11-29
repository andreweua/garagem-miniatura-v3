export type AppFlavor = 'garagem' | 'universal';

export type SyncStatus = 'local' | 'pending' | 'synced';

export type FieldType = 'text' | 'number' | 'select' | 'year' | 'boolean';

export type AttributeValue = string | number | boolean;

export interface FieldDefinition {
  key: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  options?: string[];
  required?: boolean;
  showInCard?: boolean;
  filterable?: boolean;
}

export type CollectionTemplateId =
  | 'diecast'
  | 'flowers'
  | 'orchids'
  | 'action-figures'
  | 'coins'
  | 'vinyl'
  | 'books'
  | 'watches'
  | 'custom';

export type TemplateIconName =
  | 'Car'
  | 'Sprout'
  | 'Flower2'
  | 'Sparkles'
  | 'Coins'
  | 'Disc3'
  | 'BookOpen'
  | 'Watch'
  | 'FolderKanban';

export interface CollectionTemplate {
  id: CollectionTemplateId;
  name: string;
  shortName: string;
  description: string;
  iconName: TemplateIconName;
  accentColor: string;
  itemSingular: string;
  itemPlural: string;
  defaultCategories: string[];
  conditionOptions: string[];
  fields: FieldDefinition[];
  /** Prompt especializado para futura integração do Scanner IA (v3.1 Backend Proxy) */
  aiScannerPrompt: string;
}

export type ItemStatus = 'owned' | 'wishlist' | 'trade' | 'sold';

export interface Collection {
  id: string;
  templateId: CollectionTemplateId;
  name: string;
  description: string;
  categories: string[];
  customFields: FieldDefinition[];
  createdAt: string;
  updatedAt: string;
  syncStatus: SyncStatus;
  ownerId?: string | null;
  deletedAt?: string | null;
}

export interface CollectionItem {
  id: string;
  collectionId: string;
  title: string;
  subtitle: string;
  category: string;
  status: ItemStatus;
  condition: string;
  purchasePrice: number | null;
  estimatedValue: number | null;
  currency: string;
  purchaseLocation: string;
  acquiredAt: string;
  rating: number;
  story: string;
  notes: string;
  tags: string[];
  attributes: Record<string, AttributeValue>;
  primaryPhotoId: string | null;
  createdAt: string;
  updatedAt: string;
  syncStatus: SyncStatus;
  ownerId?: string | null;
  deletedAt?: string | null;
}

export interface ItemPhoto {
  id: string;
  itemId: string;
  collectionId: string;
  blob: Blob;
  thumbnailBlob: Blob;
  mimeType: string;
  width: number;
  height: number;
  order: number;
  createdAt: string;
  remotePath?: string | null;
  syncStatus: SyncStatus;
}

export interface AppSettings {
  id: 'app';
  theme: 'dark' | 'light' | 'system';
  currency: string;
  enableUniversalTemplates: boolean;
  onboardingCompleted: boolean;
  activeCollectionId: string | null;
  lastSyncedAt: string | null;
}
