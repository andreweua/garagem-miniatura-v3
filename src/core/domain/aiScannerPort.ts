import type { AttributeValue, CollectionTemplate } from './types';

export interface AiScanSuggestion {
  title: string;
  subtitle?: string;
  category?: string;
  story?: string;
  attributes: Record<string, AttributeValue>;
  confidence?: number;
}

/**
 * Contrato desacoplado para o Scanner IA (v3.1).
 * Na v3.0 o recurso fica desativado por padrão para garantir custo zero
 * e conformidade total na Play Store, sem chaves de API no cliente.
 * Na v3.1 basta implementar este port apontando para o Backend Proxy seguro.
 */
export interface AiScannerPort {
  readonly isEnabled: boolean;
  analyzePhoto(imageBlob: Blob, template: CollectionTemplate): Promise<AiScanSuggestion>;
}

export const disabledAiScanner: AiScannerPort = {
  isEnabled: false,
  async analyzePhoto() {
    throw new Error(
      'Scanner IA está desativado na v3.0. Ele será habilitado via servidor seguro em uma atualização futura.'
    );
  }
};
