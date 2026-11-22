$env:PATH = "C:\Users\deepa\AppData\Local\Programs\nodejs;C:\Users\deepa\.cargo\bin;$env:PATH"
Set-Location "d:\project"
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  CITYFIX - WEB APPLICATION (Next.js)" -ForegroundColor Green
Write-Host "  Live at: http://localhost:3000" -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Cyan
npm run dev:web
