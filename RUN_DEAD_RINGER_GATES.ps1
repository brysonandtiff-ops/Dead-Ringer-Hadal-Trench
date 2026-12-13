# DEAD RINGER: HADAL // TRENCH — browser-source and HTTP behavior gates.
# Runtime rendering, gameplay and device acceptance need their own recorded proof.
$ErrorActionPreference = "Stop"
Push-Location $PSScriptRoot
try {
    node scripts/verify-dead-ringer.cjs
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    node --test tests/server.test.cjs
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Write-Host "Dead Ringer source and server gates passed. See docs/KNOWN_LIMITATIONS.md for remaining acceptance." -ForegroundColor Green
} finally {
    Pop-Location
}
