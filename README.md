# Garagem em Miniatura — v3.0.0

> Plataforma profissional **PWA + Android Nativo (Capacitor 7)** para colecionadores independentes de miniaturas automotivas, construída sobre o **Motor Multi-Coleção PereiraLabs** com arquitetura **Local-First (IndexedDB)** e sincronização opcional multi-usuário via **Supabase**.

Desenvolvido por: **PereiraLabs - Divisão de Tecnologia e IA | Louzada & Pereira - Soluções Digitais.**  
Pacote Android oficial (Google Play): `br.com.pereiralabs.garagemminiatura`

---

## Principais Diferenciais da v3.0

- **100% Independente por Colecionador:** Nenhum acervo pessoal embutido no app. Cada usuário cria e gerencia sua própria garagem (com opção de testar 4 miniaturas demonstrativas leves ou importar backup `.json` da v2.9.6).
- **Motor Multi-Coleção Orientado a Templates (*Schema-Driven*):** Focado por padrão em **Miniaturas Automotivas (Diecast)**, mas arquitetado para suportar qualquer tipo de coleção (Action Figures/Funko, Moedas & Cédulas, Vinis/CDs, Livros/HQs, Relógios e Coleções Personalizadas) — ativável em *Ajustes* ou compilável como *flavor* `VITE_APP_FLAVOR=universal`.
- **Armazenamento Offline Profissional (`IndexedDB` + `Dexie.js`):** Fotos salvas em `Blob` comprimido (WebP/JPEG + miniatura) com **remoção automática de metadados EXIF/GPS** — sem os travamentos e o limite de 5 MB do `localStorage`.
- **Nuvem Multi-Usuário Opcional (`Supabase`):** Login com E-mail/Google, Row-Level Security (RLS) isolando cada colecionador, Storage privado de fotos e fluxo nativo de **Exclusão de Conta** conforme política da Google Play Store.
- **Backup Portátil Completo (`.zip`):** Exporta e restaura coleções, fichas técnicas e todas as fotografias em um único arquivo.
- **Conformidade Total Google Play Store:** Build `.aab` assinado com R8/ProGuard via GitHub Actions, zero sideloading de APK externo, páginas públicas de `privacy.html` e `delete-account.html`, e tratamento nativo de câmera, barra de status e botão Voltar.

---

## Stack Tecnológica

- **Frontend:** React 19, TypeScript (strict), Tailwind CSS v4, Lucide Icons, Zod.
- **Banco Offline & Mídia:** Dexie.js (IndexedDB), Canvas EXIF Stripper, JSZip.
- **Nuvem Multi-Usuário:** Supabase (Auth + PostgreSQL RLS + Private Storage).
- **Mobile & PWA:** Capacitor 7 (Android API 35), VitePWA (Workbox).
- **Qualidade:** Vitest, Testing Library, fake-indexeddb, ESLint 9.

---

## Como Executar Localmente

```bash
# 1. Instalar dependências
npm install

# 2. (Opcional) Configurar sincronização Supabase
cp .env.example .env
# Preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY

# 3. Rodar em desenvolvimento
npm run dev

# 4. Rodar lint, testes e build de produção
npm run lint
npm run test
npm run build

# 5. Sincronizar com Android (Capacitor)
npm run cap:android
```

---

## Configuração do Supabase (Sincronização Multi-Usuário)

1. Crie um projeto gratuito em [supabase.com](https://supabase.com).
2. Abra o **SQL Editor** e execute o arquivo [`supabase/schema.sql`](./supabase/schema.sql).
3. Em **Project Settings ➔ API**, copie a `Project URL` e a `anon public key` para `.env` (local) e para os **Secrets** do GitHub Actions (`VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`).
4. Opcionalmente habilite o provedor **Google** em *Authentication ➔ Providers*.

---

## Publicação na Google Play Store

Consulte o passo a passo completo em [`docs/PLAY_STORE_CHECKLIST.md`](./docs/PLAY_STORE_CHECKLIST.md).
