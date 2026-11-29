# Changelog

Todas as mudanças notáveis deste projeto são documentadas neste arquivo seguindo o padrão [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [3.0.0] - 2026-11-29

### Adicionado
- Reestruturação arquitetural completa em pasta limpa com pacote definitivo `br.com.pereiralabs.garagemminiatura`.
- **Motor Multi-Coleção Orientado a Templates:** suporte nativo a Miniaturas Automotivas (padrão) e templates extensíveis para Action Figures, Moedas/Cédulas, Vinis/CDs, Livros/HQs, Relógios e Coleção Personalizada (com campos customizados por coleção).
- **Persistência Offline Profissional (IndexedDB + Dexie.js):** armazenamento binário `Blob` com miniaturas otimizadas e remoção automática de metadados EXIF/GPS.
- **Sincronização Multi-Usuário Supabase:** schema SQL com RLS (`supabase/schema.sql`), Storage privado por usuário, sincronização bidirecional *Local-First* e função `delete_my_account()` para conformidade Play Store.
- **Backup Portátil `.zip` & Migrador v2.9.6:** exportação/importação completa com fotos e importação de acervos JSON da versão 2.9.x.
- **Conformidade Google Play Store:** páginas públicas `public/privacy.html` e `public/delete-account.html`, pipeline CI/CD gerando Android App Bundle (`.aab`) assinado com R8/ProGuard e guia `docs/PLAY_STORE_CHECKLIST.md`.
- **Design System & Testes:** interface modular com Tailwind CSS v4 + Lucide Icons, navegação inferior nativa, suporte ao botão Voltar físico do Android, ESLint 9 e suíte de testes unitários com Vitest.

### Removido
- Removido catálogo pessoal fixo (`cars.ts` e ~25,8 MB de fotos pessoais do bundle).
- Removido endpoint hardcoded de interceptação ao Google Drive pessoal (`curatorEndpoints.ts`).
- Removido PIN hardcoded (`2026`) no cliente e fluxo de download/sideloading de `.apk` externo (incompatível com a Google Play Store).
- Desativado Scanner IA direto no cliente para a v3.0 (mantida porta desacoplada `AiScannerPort` para futuro Backend Proxy na v3.1).
