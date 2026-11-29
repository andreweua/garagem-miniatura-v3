# ==============================================================================
# Gerador Seguro de Keystore de Upload — Google Play Store (PereiraLabs)
# Salva a chave FORA do repositório Git e copia o Base64 para o Clipboard.
# ==============================================================================
$ErrorActionPreference = "Stop"

$keytool = (Get-Command keytool -ErrorAction SilentlyContinue).Source
if (-not $keytool) {
  $fallback = "C:\Program Files\Eclipse Adoptium\jdk-17.0.20.101-hotspot\bin\keytool.exe"
  if (Test-Path $fallback) { $keytool = $fallback }
}
if (-not $keytool) {
  Write-Error "keytool não encontrado. Instale o JDK 17+ ou adicione ao PATH."
  exit 1
}

$outDir = "E:\Back up Andrew\IA\.chaves-playstore\garagem-miniatura-v3"
New-Item -ItemType Directory -Path $outDir -Force | Out-Null
$keystorePath = Join-Path $outDir "release.keystore"
$alias = "garagem-upload"

if (Test-Path $keystorePath) {
  Write-Host "AVISO: Já existe uma keystore em: $keystorePath" -ForegroundColor Yellow
  Write-Host "Se deseja apenas copiar o Base64 dela para o Clipboard, pressione ENTER."
  $resp = Read-Host "Digite 'NOVA' para sobrescrever (NÃO faça isso se já publicou na Play Store)"
  if ($resp -ne "NOVA") {
    [Convert]::ToBase64String([IO.File]::ReadAllBytes($keystorePath)) | Set-Clipboard
    Write-Host "`nBase64 da keystore existente copiado para a área de transferência!" -ForegroundColor Green
    Write-Host "Cole no Secret ANDROID_KEYSTORE_BASE64 do GitHub." -ForegroundColor Cyan
    exit 0
  }
  Remove-Item $keystorePath -Force
}

Write-Host "`n=== Geração da Chave de Assinatura Google Play Store ===" -ForegroundColor Cyan
Write-Host "App: Garagem em Miniatura (br.com.pereiralabs.garagemminiatura)"
Write-Host "Alias: $alias"
Write-Host "Destino (fora do Git): $keystorePath`n"

$secPass1 = Read-Host "Crie uma senha forte (mín. 8 caracteres) e guarde no seu cofre" -AsSecureString
$secPass2 = Read-Host "Confirme a senha" -AsSecureString

$bstr1 = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secPass1)
$bstr2 = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secPass2)
try {
  $pass1 = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr1)
  $pass2 = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr2)
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr1)
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr2)
}

if ($pass1 -ne $pass2) {
  Write-Error "As senhas não coincidem. Execute o script novamente."
  exit 1
}
if ($pass1.Length -lt 8) {
  Write-Error "Use uma senha com pelo menos 8 caracteres."
  exit 1
}

& $keytool -genkeypair -v `
  -keystore $keystorePath `
  -storetype PKCS12 `
  -alias $alias `
  -keyalg RSA `
  -keysize 2048 `
  -validity 10000 `
  -storepass $pass1 `
  -keypass $pass1 `
  -dname "CN=Andrew Pereira, OU=PereiraLabs, O=Louzada e Pereira Solucoes Digitais, L=Brasil, ST=MG, C=BR"

if ($LASTEXITCODE -ne 0) {
  Write-Error "Falha ao gerar keystore."
  exit 1
}

[Convert]::ToBase64String([IO.File]::ReadAllBytes($keystorePath)) | Set-Clipboard

Write-Host "`n============================================================" -ForegroundColor Green
Write-Host "KEYSTORE GERADA COM SUCESSO!" -ForegroundColor Green
Write-Host "Arquivo salvo em: $keystorePath"
Write-Host "IMPORTANTE: Faça backup deste arquivo e da senha em local seguro!" -ForegroundColor Yellow
Write-Host "`nO conteúdo Base64 já foi copiado para o seu Ctrl+V." -ForegroundColor Cyan
Write-Host "Cadastre estes 4 Secrets em:"
Write-Host "https://github.com/andreweua/garagem-miniatura-v3/settings/secrets/actions" -ForegroundColor Cyan
Write-Host "  1. ANDROID_KEYSTORE_BASE64  -> Ctrl+V (já copiado)"
Write-Host "  2. KEYSTORE_PASSWORD        -> (a senha que você acabou de criar)"
Write-Host "  3. KEY_ALIAS                -> $alias"
Write-Host "  4. KEY_PASSWORD             -> (a mesma senha)"
Write-Host "============================================================`n" -ForegroundColor Green
