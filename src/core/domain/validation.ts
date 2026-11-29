import { z } from 'zod';

export const customFieldSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2, 'Identificador do campo muito curto')
    .max(40, 'Identificador muito longo')
    .regex(/^[a-zA-Z0-9_]+$/, 'Use apenas letras, números e sublinhado'),
  label: z.string().trim().min(2, 'Informe o nome do campo').max(50, 'Nome do campo muito longo'),
  type: z.enum(['text', 'number', 'select', 'year', 'boolean']),
  placeholder: z.string().max(80).optional(),
  options: z.array(z.string().trim().min(1)).optional(),
  required: z.boolean().optional(),
  showInCard: z.boolean().optional(),
  filterable: z.boolean().optional()
});

export const collectionInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Dê um nome com pelo menos 2 caracteres')
    .max(60, 'Nome muito longo (máx. 60 caracteres)'),
  description: z.string().trim().max(240, 'Descrição muito longa (máx. 240 caracteres)').default(''),
  templateId: z.enum([
    'diecast',
    'flowers',
    'orchids',
    'action-figures',
    'coins',
    'vinyl',
    'books',
    'watches',
    'custom'
  ]),
  categories: z.array(z.string().trim().min(1)).min(1, 'Inclua ao menos uma categoria'),
  customFields: z.array(customFieldSchema).default([])
});

export const collectionItemInputSchema = z.object({
  collectionId: z.string().min(1, 'Coleção obrigatória'),
  title: z
    .string()
    .trim()
    .min(2, 'Informe o nome ou modelo do item (mín. 2 caracteres)')
    .max(120, 'Título muito longo'),
  subtitle: z.string().trim().max(120).default(''),
  category: z.string().trim().min(1, 'Selecione uma categoria'),
  status: z.enum(['owned', 'wishlist', 'trade', 'sold']).default('owned'),
  condition: z.string().trim().max(60).default(''),
  purchasePrice: z.number().nonnegative('O valor não pode ser negativo').nullable().default(null),
  estimatedValue: z.number().nonnegative('O valor não pode ser negativo').nullable().default(null),
  currency: z.string().trim().min(3).max(3).default('BRL'),
  purchaseLocation: z.string().trim().max(120).default(''),
  acquiredAt: z.string().trim().max(20).default(''),
  rating: z.number().int().min(0).max(5).default(0),
  story: z.string().trim().max(4000).default(''),
  notes: z.string().trim().max(2000).default(''),
  tags: z.array(z.string().trim().min(1).max(30)).max(15).default([]),
  attributes: z.record(z.union([z.string(), z.number(), z.boolean()])).default({})
});

export type CollectionInput = z.infer<typeof collectionInputSchema>;
export type CollectionItemInput = z.infer<typeof collectionItemInputSchema>;
