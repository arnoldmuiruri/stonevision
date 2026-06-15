# Sets Vercel production env vars by reading from .env
# Run: cd stonevision; .\scripts\set-vercel-env.ps1

param([string]$Environment = "production")

$envFile = Join-Path (Join-Path $PSScriptRoot "..") ".env"
if (-not (Test-Path $envFile)) {
    Write-Error ".env not found at $envFile"
    exit 1
}

# Keys to push to Vercel (skip placeholder values)
$keys = @(
    "REPLICATE_API_TOKEN",
    "RESEND_API_KEY",
    "AUTH_SECRET",
    "EMAIL_FROM",
    "DEFAULT_TENANT_ID"
)

$lines = Get-Content $envFile

foreach ($key in $keys) {
    $line = $lines | Where-Object { $_ -match "^$key=" } | Select-Object -First 1
    if (-not $line) {
        Write-Host "  SKIP $key (not found in .env)"
        continue
    }

    $value = ($line -replace "^$key=", "").Trim('"').Trim("'")
    if ([string]::IsNullOrWhiteSpace($value) -or $value -match "^<|replace-with") {
        Write-Host "  SKIP $key (placeholder value)"
        continue
    }

    Write-Host "  SET  $key -> Vercel $Environment"
    $value | vercel env add $key $Environment 2>&1 | Where-Object { $_ -notmatch "^\s*$" }
}

# NEXT_PUBLIC_APP_URL for production domain
Write-Host "  SET  NEXT_PUBLIC_APP_URL -> Vercel $Environment"
"https://stonevision-two.vercel.app" | vercel env add NEXT_PUBLIC_APP_URL $Environment 2>&1

Write-Host ""
Write-Host "Done. Run: vercel env ls"
