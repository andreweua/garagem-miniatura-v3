# Checklist de Publicação na Google Play Store — Garagem em Miniatura (`v3.0.0`)

Pacote definitivo: **`br.com.pereiralabs.garagemminiatura`**

---

## 1. Gerar a Chave de Assinatura de Upload (uma única vez)

No computador (com JDK instalado), gere seu arquivo `release.keystore` e guarde-o em local extremamente seguro (ex.: cofre de senhas + backup offline — **nunca envie para o GitHub**):

```bash
keytool -genkey -v \
  -keystore release.keystore \
  -alias garagem-upload \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

Converta para Base64 (no PowerShell) para cadastrar nos Secrets do GitHub Actions:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("release.keystore")) | Set-Clipboard
```

Cadastre em **GitHub ➔ Settings ➔ Secrets and variables ➔ Actions**:
- `ANDROID_KEYSTORE_BASE64`: conteúdo Base64 copiado acima
- `KEYSTORE_PASSWORD`: senha da keystore
- `KEY_ALIAS`: `garagem-upload`
- `KEY_PASSWORD`: senha da chave
- *(Opcional Nuvem)* `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`

---

## 2. Compilar o Android App Bundle (`.aab`) Assinado

1. Crie e envie uma tag de versão (`git tag v3.0.0 && git push origin v3.0.0`) **ou** execute manualmente o workflow **Build Android Release AAB** na aba *Actions* do GitHub.
2. Baixe o artefato `Garagem-Miniatura-v3.0.0-PlayStore-AAB` contendo `app-release.aab`.

---

## 3. Preenchimento na Google Play Console

- **Play App Signing:** Deixe ativado (recomendado pelo Google).
- **URL da Política de Privacidade:** `https://andreweua.github.io/<seu-repo>/privacy.html`
- **URL de Exclusão de Conta (Data Safety):** `https://andreweua.github.io/<seu-repo>/delete-account.html`
- **Acesso ao App:** *"Todas as funcionalidades estão disponíveis sem restrições"* (pois o app funciona offline sem exigir login; caso queira testar a nuvem na revisão, forneça uma conta de teste opcional).
- **Segurança dos Dados (*Data Safety*):**
  - Se usado **sem Supabase**: *"Não, o app não coleta nem compartilha dados do usuário"*.
  - Se usado **com Supabase**: declarar coleta opcional de *E-mail* (autenticação) e *Fotos/Conteúdo do usuário* (sincronização pessoal), **criptografado em trânsito**, **não compartilhado com terceiros**, com **exclusão solicitável pelo usuário**.
- **Ativos Gráficos Obrigatórios:**
  - Ícone de alta resolução: `512 × 512 px` PNG
  - Gráfico de recursos (*Feature Graphic*): `1024 × 500 px` PNG/JPEG
  - Mínimo de 2 capturas de tela de celular (recomendado 4 a 6 telas: Onboarding, Garagem/Catálogo, Ficha Técnica, Estúdio 4:3, Estatísticas).
- **Teste Fechado (Conta Pessoal Google Play):** Contas pessoais novas exigem 12 testadores por 14 dias consecutivos na faixa de *Teste Fechado* antes de liberar para Produção.
