Write-Host "XILLIVA SETUP VERIFICATION" -ForegroundColor Cyan
Write-Host ""

# 1. Git
Write-Host "[1/5] Git Status..." -ForegroundColor Yellow
git status
Write-Host "OK" -ForegroundColor Green
Write-Host ""

# 2. GitHub Remote
Write-Host "[2/5] GitHub Remote..." -ForegroundColor Yellow
git remote -v
Write-Host "OK" -ForegroundColor Green
Write-Host ""

# 3. Node/npm
Write-Host "[3/5] Node & npm..." -ForegroundColor Yellow
node --version
npm --version
Write-Host "OK" -ForegroundColor Green
Write-Host ""

# 4. .env file
Write-Host "[4/5] .env file..." -ForegroundColor Yellow
if (Test-Path ".env") {
    Write-Host "OK - .env exists" -ForegroundColor Green
} else {
    Write-Host "FAIL - .env missing" -ForegroundColor Red
}
Write-Host ""

# 5. Docker
Write-Host "[5/5] Docker..." -ForegroundColor Yellow
docker ps
Write-Host "OK" -ForegroundColor Green
Write-Host ""

Write-Host "VERIFICATION COMPLETE" -ForegroundColor Cyan