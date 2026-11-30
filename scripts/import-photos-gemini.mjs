#!/usr/bin/env node
/**
 * Importador Automático de Fotos em Lote com Gemini Vision (PereiraLabs)
 * ----------------------------------------------------------------------
 * Lê uma pasta local de fotos (ex.: álbum baixado do Google Fotos),
 * identifica automaticamente cada item com o Google Gemini Vision e gera
 * um arquivo .zip pronto para importar em 1 clique no Garagem em Miniatura v3.0
 * (Ajustes -> Importar Backup .zip -> Sincronizar com Supabase).
 *
 * Uso:
 *   npm run import:ia -- "C:\caminho\fotos-google-photos"
 *   npm run import:ia -- "C:\caminho\orquideas" --template=orchids --name="Meu Orquidário"
 *   npm run import:ia -- "C:\caminho\fotos" --limit=5
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import JSZip from 'jszip';

const SUPPORTED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MODELS_FALLBACK = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.8-flash',
  'gemini-3-flash-preview'
];

const TEMPLATE_PROMPTS = {
  diecast: {
    defaultName: 'Garagem Importada (Google Fotos + IA)',
    categories: [
      'Clássico',
      'Nacional',
      'Esportivo',
      'Muscle Car',
      'JDM / Importado',
      'Picape & Utilitário',
      'Viatura & Serviço',
      'Competição / F1'
    ],
    prompt: `Você é um curador especialista em miniaturas automotivas (diecast).
Analise a foto e retorne APENAS um JSON válido com esta estrutura exata (em português do Brasil):
{
  "title": "Marca e Modelo (ex: Porsche 911 GT3 RS)",
  "category": "Uma destas: Clássico, Nacional, Esportivo, Muscle Car, JDM / Importado, Picape & Utilitário, Viatura & Serviço, Competição / F1",
  "condition": "Ótimo estado",
  "story": "Resumo histórico e visual de 2 a 3 frases sobre o veículo real e a miniatura.",
  "tags": ["tag1", "tag2", "tag3"],
  "attributes": {
    "marca": "Marca do veículo",
    "modelo": "Modelo do veículo",
    "ano": "Ano aproximado ou vazio se incerto",
    "cor": "Cor predominante",
    "escala": "Somente se claramente visível/dedutível (ex: 1:64, 1:43, 1:18), caso contrário deixe vazio",
    "fabricante": "Somente se a marca da miniatura (Hot Wheels, Matchbox, Mini GT, Maisto, Welly...) estiver visível, caso contrário deixe vazio"
  }
}
Regra crítica: NÃO invente fabricante nem escala se não estiverem claros na foto.`
  },
  orchids: {
    defaultName: 'Orquidário Importado (Google Fotos + IA)',
    categories: [
      'Cattleya',
      'Phalaenopsis',
      'Dendrobium',
      'Oncidium',
      'Vanda',
      'Cymbidium',
      'Laelia / Brassavola',
      'Espécie Nativa',
      'Híbrida / Outras Flores'
    ],
    prompt: `Você é um botânico especialista em orquídeas.
Analise a foto e retorne APENAS um JSON válido em português do Brasil:
{
  "title": "Nome popular ou espécie provável da orquídea",
  "category": "Uma destas: Cattleya, Phalaenopsis, Dendrobium, Oncidium, Vanda, Cymbidium, Laelia / Brassavola, Espécie Nativa, Híbrida / Outras Flores",
  "condition": "Em floração",
  "story": "Descrição visual e dicas curtas de cultivo (2 a 3 frases).",
  "tags": ["orquidea", "genero", "cor"],
  "attributes": {
    "especie": "Espécie ou híbrido provável",
    "genero": "Gênero botânico",
    "corFlor": "Cor predominante da flor",
    "epocaFloracao": "Primavera, Verão, Outono, Inverno ou O ano todo",
    "luminosidade": "Sombra filtrada (70%) ou Meia-sombra (50%)",
    "substrato": "Casca de pinus + carvão"
  }
}`
  },
  flowers: {
    defaultName: 'Jardim Importado (Google Fotos + IA)',
    categories: [
      'Orquídeas',
      'Rosas & Arbustos',
      'Suculentas & Cactos',
      'Bromélias & Tropicais',
      'Folhagens & Samambaias',
      'Bonsai',
      'Flores de Jardim',
      'Espécies Nativas'
    ],
    prompt: `Você é um botânico especialista em flores e plantas ornamentais.
Analise a foto e retorne APENAS um JSON válido em português do Brasil:
{
  "title": "Nome popular da flor ou planta",
  "category": "Uma destas: Orquídeas, Rosas & Arbustos, Suculentas & Cactos, Bromélias & Tropicais, Folhagens & Samambaias, Bonsai, Flores de Jardim, Espécies Nativas",
  "condition": "Em floração",
  "story": "Descrição curta e cuidados recomendados (2 a 3 frases).",
  "tags": ["planta", "flor"],
  "attributes": {
    "especie": "Nome científico provável",
    "genero": "Gênero ou variedade",
    "corFlor": "Cor da flor ou folhagem",
    "epocaFloracao": "Primavera, Verão, Outono, Inverno ou O ano todo",
    "luminosidade": "Sol pleno, Meia-sombra ou Sombra iluminada"
  }
}`
  }
};

function readGeminiKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim();
  const candidates = [
    path.resolve('.env'),
    path.resolve('../colecao-carrinhos-main/colecao-carrinhos-main/.env')
  ];
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, 'utf-8');
    const m = text.match(/^(?:VITE_)?GEMINI_API_KEY\s*=\s*([^\r\n#]+)/m);
    if (m && m[1].trim()) return m[1].trim().replace(/^["']|["']$/g, '');
  }
  return '';
}

function getMime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}

async function analyzeWithGemini(apiKey, imgBuffer, mimeType, prompt) {
  const base64 = imgBuffer.toString('base64');
  let lastError = null;

  for (const model of MODELS_FALLBACK) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64 } }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json'
        }
      })
    });

    if (res.ok) {
      const json = await res.json();
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const cleaned = rawText.replace(/^```json\s*|\s*```$/g, '').trim();
      return { data: JSON.parse(cleaned), model };
    }

    lastError = `HTTP ${res.status} (${model}): ${(await res.text()).slice(0, 200)}`;
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 3000));
    }
  }

  throw new Error(lastError || 'Falha ao consultar Gemini Vision');
}

function collectImages(dirPath) {
  const results = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectImages(full));
    } else if (SUPPORTED_EXT.has(path.extname(entry.name).toLowerCase())) {
      results.push(full);
    }
  }
  return results.sort();
}

async function main() {
  const args = process.argv.slice(2);
  const folderArg = args.find((a) => !a.startsWith('--'));
  const templateArg = (args.find((a) => a.startsWith('--template='))?.split('=')[1] || 'diecast').trim();
  const nameArg = args.find((a) => a.startsWith('--name='))?.split('=')[1]?.trim();
  const limitArg = Number(args.find((a) => a.startsWith('--limit='))?.split('=')[1] || 0);

  if (!folderArg || !fs.existsSync(folderArg)) {
    console.error('Uso: npm run import:ia -- "C:\\caminho\\para\\pasta-de-fotos" [--template=diecast|orchids|flowers] [--name="Nome"] [--limit=10]');
    process.exit(1);
  }

  const apiKey = readGeminiKey();
  if (!apiKey) {
    console.error('Erro: GEMINI_API_KEY não encontrada. Defina GEMINI_API_KEY no arquivo .env local.');
    process.exit(1);
  }

  const tpl = TEMPLATE_PROMPTS[templateArg] ?? TEMPLATE_PROMPTS.diecast;
  const templateId = TEMPLATE_PROMPTS[templateArg] ? templateArg : 'diecast';
  let files = collectImages(path.resolve(folderArg));
  if (limitArg > 0) files = files.slice(0, limitArg);

  if (files.length === 0) {
    console.error('Nenhuma foto (.jpg, .jpeg, .png, .webp) encontrada em:', folderArg);
    process.exit(1);
  }

  console.log(`\nIniciando leitura inteligente de ${files.length} foto(s) [template: ${templateId}]...\n`);

  const zip = new JSZip();
  const photosFolder = zip.folder('photos');
  const now = new Date().toISOString();
  const collectionId = crypto.randomUUID();
  const items = [];
  const photoIndex = [];

  for (let i = 0; i < files.length; i++) {
    const filePath = files[i];
    const baseName = path.basename(filePath);
    const imgBuf = fs.readFileSync(filePath);
    const mimeType = getMime(filePath);
    const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';

    process.stdout.write(`[${i + 1}/${files.length}] Analisando ${baseName}... `);

    let parsed = {};
    try {
      const result = await analyzeWithGemini(apiKey, imgBuf, mimeType, tpl.prompt);
      parsed = result.data || {};
      console.log(`OK -> ${parsed.title || baseName} (${result.model})`);
    } catch (err) {
      console.log(`AVISO (usando nome do arquivo): ${err.message}`);
    }

    const itemId = crypto.randomUUID();
    const photoId = crypto.randomUUID();
    const photoFileName = `${photoId}.${ext}`;
    photosFolder.file(photoFileName, imgBuf);

    photoIndex.push({
      id: photoId,
      itemId,
      collectionId,
      mimeType,
      width: 1200,
      height: 900,
      order: 0,
      createdAt: now,
      fileName: photoFileName
    });

    const attrs = {};
    for (const [k, v] of Object.entries(parsed.attributes || {})) {
      if (typeof v === 'string' && v.trim() && v.trim() !== '—') attrs[k] = v.trim();
      else if (typeof v === 'number' || typeof v === 'boolean') attrs[k] = v;
    }

    const subtitleParts = Object.values(attrs).slice(0, 3).map(String);
    const category = tpl.categories.includes(parsed.category)
      ? parsed.category
      : tpl.categories[0];

    items.push({
      id: itemId,
      collectionId,
      title: (parsed.title || baseName.replace(/\.[^.]+$/, '')).trim(),
      subtitle: subtitleParts.join(' • '),
      category,
      status: 'owned',
      condition: parsed.condition || 'Ótimo estado',
      purchasePrice: null,
      estimatedValue: null,
      currency: 'BRL',
      purchaseLocation: '',
      acquiredAt: '',
      rating: 0,
      story: (parsed.story || '').trim(),
      notes: `Importado automaticamente de: ${baseName}`,
      tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 8).map(String) : ['ia-import'],
      attributes: attrs,
      primaryPhotoId: photoId,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'pending',
      ownerId: null,
      deletedAt: null
    });

    // Pequena pausa para respeitar limites de requisição
    if (i < files.length - 1) {
      await new Promise((r) => setTimeout(r, 600));
    }
  }

  const collections = [
    {
      id: collectionId,
      templateId,
      name: nameArg || tpl.defaultName,
      description: `Coleção gerada automaticamente a partir de ${files.length} fotos via Gemini Vision.`,
      categories: tpl.categories,
      customFields: [],
      createdAt: now,
      updatedAt: now,
      syncStatus: 'pending',
      ownerId: null,
      deletedAt: null
    }
  ];

  const manifest = {
    format: 'pereiralabs-collection-backup',
    schemaVersion: 3,
    exportedAt: now,
    collectionsCount: 1,
    itemsCount: items.length,
    photosCount: photoIndex.length
  };

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('data.json', JSON.stringify({ collections, items, photoIndex }, null, 2));

  const outDir = path.resolve('exports');
  fs.mkdirSync(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const outZip = path.join(outDir, `acervo-ia-${templateId}-${stamp}.zip`);
  const zipBuf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  fs.writeFileSync(outZip, zipBuf);

  console.log(`\nConcluído! Arquivo pronto para importar no app:`);
  console.log(`  ${outZip}`);
  console.log(`Abra Ajustes -> Importar Backup (.zip) e depois clique em Sincronizar!\n`);
}

main().catch((err) => {
  console.error('Erro fatal:', err);
  process.exit(1);
});
