import type { AppFlavor, CollectionTemplateId } from './types';

export interface FlavorConfig {
  flavor: AppFlavor;
  appName: string;
  shortName: string;
  tagline: string;
  defaultTemplateId: CollectionTemplateId;
  defaultCollectionName: string;
  universalTemplatesByDefault: boolean;
  appId: string;
  publicSiteUrl: string;
  supportEmail: string;
  developerSignature: string;
}

const rawFlavor = (import.meta.env.VITE_APP_FLAVOR as string | undefined)?.trim().toLowerCase();
const activeFlavor: AppFlavor = rawFlavor === 'universal' ? 'universal' : 'garagem';

const publicSiteUrl =
  (import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined)?.replace(/\/+$/, '') ||
  'https://andreweua.github.io/garagem-miniatura-v3';

export const FLAVOR_CONFIG: FlavorConfig =
  activeFlavor === 'universal'
    ? {
        flavor: 'universal',
        appName: 'Acervo PereiraLabs',
        shortName: 'Acervo',
        tagline: 'Organize qualquer coleção com padrão profissional',
        defaultTemplateId: 'diecast',
        defaultCollectionName: 'Minha Primeira Coleção',
        universalTemplatesByDefault: true,
        appId: 'br.com.pereiralabs.acervo',
        publicSiteUrl,
        supportEmail: 'louzadaepereira@gmail.com',
        developerSignature:
          'Desenvolvido por: PereiraLabs - Divisão de Tecnologia e IA | Louzada & Pereira - Soluções Digitais.'
      }
    : {
        flavor: 'garagem',
        appName: 'Garagem em Miniatura',
        shortName: 'GaragemMini',
        tagline: 'Catálogo profissional para colecionadores de miniaturas automotivas',
        defaultTemplateId: 'diecast',
        defaultCollectionName: 'Minha Garagem',
        universalTemplatesByDefault: false,
        appId: 'br.com.pereiralabs.garagemminiatura',
        publicSiteUrl,
        supportEmail: 'louzadaepereira@gmail.com',
        developerSignature:
          'Desenvolvido por: PereiraLabs - Divisão de Tecnologia e IA | Louzada & Pereira - Soluções Digitais.'
      };
