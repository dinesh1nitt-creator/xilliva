# Squiggly startup script
Set-Location $PSScriptRoot

# ── 1. Kill any stale Docker processes + reset WSL2 ─────────────────────────
Write-Host "Resetting Docker engine..." -NoNewline
Get-Process | Where-Object { $_.Name -like "com.docker.backend" } |
  Stop-Process -Force -ErrorAction SilentlyContinue
wsl --shutdown 2>$null
Start-Sleep 5
Write-Host " done" -ForegroundColor DarkGray

# ── 2. Start Docker Desktop ───────────────────────────────────────────────────
Write-Host "Starting Docker Desktop..." -NoNewline
Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"
Write-Host " launched" -ForegroundColor DarkGray

# ── 3. Wait until Docker engine responds (up to 3 minutes) ──────────────────
Write-Host "Waiting for Docker engine" -NoNewline
$engineReady = $false
for ($i = 0; $i -lt 36; $i++) {
  Start-Sleep 5
  Write-Host "." -NoNewline
  if (-not (Test-Path "\\.\pipe\dockerDesktopLinuxEngine")) { continue }
  $pipe = New-Object System.IO.Pipes.NamedPipeClientStream(
    ".", "dockerDesktopLinuxEngine",
    [System.IO.Pipes.PipeDirection]::InOut,
    [System.IO.Pipes.PipeOptions]::Asynchronous)
  try {
    $c = $pipe.ConnectAsync(1500); if (-not $c.Wait(2000)) { continue }
    $req   = "GET /_ping HTTP/1.1`r`nHost: localhost`r`nConnection: close`r`n`r`n"
    $bytes = [System.Text.Encoding]::ASCII.GetBytes($req)
    $wt    = $pipe.WriteAsync($bytes, 0, $bytes.Length); $wt.Wait(2000) | Out-Null
    $buf   = New-Object byte[] 256
    $cts   = New-Object System.Threading.CancellationTokenSource(4000)
    $rt    = $pipe.ReadAsync($buf, 0, $buf.Length, $cts.Token)
    if ($rt.Wait(5000) -and $rt.Result -gt 0) { $engineReady = $true; break }
  } catch {}
  finally { $pipe.Dispose() }
}
Write-Host ""

if (-not $engineReady) {
  Write-Host "Docker engine did not start after 3 minutes." -ForegroundColor Red
  Write-Host "  Open Docker Desktop manually, wait for the green 'Running' status, then re-run this script."
  exit 1
}
Write-Host "Docker engine ready" -ForegroundColor Green

# ── 4. Start containers ──────────────────────────────────────────────────────
Write-Host "Starting containers..." -NoNewline
$out = cmd /c "docker compose up -d 2>&1"
if ($LASTEXITCODE -ne 0) {
  Write-Host ""
  Write-Host "docker compose failed:" -ForegroundColor Red
  Write-Host ($out -join "`n")
  exit 1
}
Write-Host " OK" -ForegroundColor Green

# ── 5. Wait for PostgreSQL ───────────────────────────────────────────────────
Write-Host "Waiting for PostgreSQL" -NoNewline
$pgUp = $false
for ($i = 0; $i -lt 20; $i++) {
  Start-Sleep 1
  Write-Host "." -NoNewline
  $tcp = New-Object System.Net.Sockets.TcpClient
  try {
    $r = $tcp.ConnectAsync("localhost", 5432)
    if ($r.Wait(1000) -and $tcp.Connected) { $pgUp = $true; break }
  } catch {}
  finally { $tcp.Dispose() }
}
Write-Host ""
if (-not $pgUp) {
  Write-Host "PostgreSQL did not come up. Try running: docker compose logs postgres" -ForegroundColor Red
  exit 1
}
Write-Host "PostgreSQL ready" -ForegroundColor Green

# ── 6. Start API in a new terminal window ────────────────────────────────────
Write-Host "Starting API server..." -NoNewline
Start-Process powershell -ArgumentList "-NoExit", "-Command", `
  "Set-Location '$PSScriptRoot\apps\api'; `$host.UI.RawUI.WindowTitle = 'Squiggly API :3001'; npx ts-node src/index.ts"
Start-Sleep 3
Write-Host " OK" -ForegroundColor Green

# ── 7. Start Next.js in a new terminal window ────────────────────────────────
Write-Host "Starting dashboard..." -NoNewline
Start-Process powershell -ArgumentList "-NoExit", "-Command", `
  "Set-Location '$PSScriptRoot\apps\web'; `$host.UI.RawUI.WindowTitle = 'Squiggly Web :3000'; npm run dev"
Write-Host " OK" -ForegroundColor Green

# ── 8. Summary ───────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "✅ Squiggly is running!" -ForegroundColor Green
Write-Host "   Dashboard: http://localhost:3000" -ForegroundColor Cyan
Write-Host "   API:       http://localhost:3001" -ForegroundColor Cyan
Write-Host "   Login:     priya@fashionhouse.com / Demo@1234" -ForegroundColor Cyan
Write-Host ""
