Write-Host "Starting Xilliva..." -ForegroundColor Cyan

cd C:\Users\Madhu\squiggly-app

Write-Host "Starting Docker containers..." -ForegroundColor Yellow
docker-compose up -d

Write-Host "Waiting for database..." -ForegroundColor Yellow
Start-Sleep -Seconds 3

Write-Host "Verifying setup..." -ForegroundColor Green
.\verify-setup.ps1

Write-Host "Starting API server on port 3001..." -ForegroundColor Cyan
cd apps/api
npm run dev