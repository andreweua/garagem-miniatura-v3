import { describe, expect, it } from 'vitest';
import {
  COLLECTION_TEMPLATES,
  getAvailableTemplates,
  getEffectiveFields,
  getTemplateById
} from './templates';

describe('Motor de Templates Multi-Coleção', () => {
  it('retorna apenas Miniaturas Automotivas quando o modo universal está desativado', () => {
    const templates = getAvailableTemplates(false);
    expect(templates).toHaveLength(1);
    expect(templates[0].id).toBe('diecast');
  });

  it('retorna todos os 9 templates incluindo Flores & Plantas e Orquídeas no modo universal', () => {
    const templates = getAvailableTemplates(true);
    expect(templates.length).toBeGreaterThanOrEqual(9);
    expect(templates.map((t) => t.id)).toContain('diecast');
    expect(templates.map((t) => t.id)).toContain('flowers');
    expect(templates.map((t) => t.id)).toContain('orchids');
    expect(templates.map((t) => t.id)).toContain('coins');
    expect(templates.map((t) => t.id)).toContain('vinyl');
    expect(templates.map((t) => t.id)).toContain('action-figures');

    const flowers = getTemplateById('flowers');
    expect(flowers.name).toBe('Flores & Plantas');
    expect(flowers.defaultCategories).toContain('Suculentas & Cactos');

    const orchids = getTemplateById('orchids');
    expect(orchids.name).toBe('Orquídeas');
    expect(orchids.defaultCategories).toContain('Cattleya');
    expect(orchids.defaultCategories).toContain('Phalaenopsis');
    expect(orchids.fields.map((f) => f.key)).toEqual(
      expect.arrayContaining(['especie', 'genero', 'epocaFloracao', 'substrato', 'perfumada'])
    );
  });

  it('mescla campos do template com campos personalizados sem duplicar chaves', () => {
    const fields = getEffectiveFields({
      templateId: 'diecast',
      customFields: [
        { key: 'marca', label: 'Marca Duplicada', type: 'text' },
        { key: 'prateleira', label: 'Prateleira', type: 'text', showInCard: true }
      ]
    });

    const marcaCount = fields.filter((f) => f.key === 'marca').length;
    expect(marcaCount).toBe(1);
    expect(fields.some((f) => f.key === 'prateleira')).toBe(true);
    expect(getTemplateById('diecast').id).toBe(COLLECTION_TEMPLATES.diecast.id);
  });
});
