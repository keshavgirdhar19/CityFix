$env:PATH = "C:\Users\deepa\AppData\Local\Programs\nodejs;C:\Users\deepa\.cargo\bin;$env:PATH"
Set-Location "d:\project"

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  CITYFIX UNIFIED PRODUCTION SERVER" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Web Access:       http://localhost:3000" -ForegroundColor Yellow
Write-Host "  Mobile Phone:     http://10.112.151.33:3000" -ForegroundColor Green
Write-Host "  Desktop Client:   d:\project\deploy\CityFix.exe" -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Cyan

npm run start --workspace=@cityfix/web
