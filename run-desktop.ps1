$env:PATH = "C:\Users\deepa\AppData\Local\Programs\nodejs;C:\Users\deepa\.cargo\bin;$env:PATH"
Set-Location "d:\project"
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  CITYFIX - DESKTOP GUI APPLICATION" -ForegroundColor Green
Write-Host "  Starting desktop engine..." -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Cyan

Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm run dev:desktop:ui" -WindowStyle Hidden

Start-Sleep -Seconds 3

Write-Host "Launching Native Desktop Window..." -ForegroundColor Green
$edgePath = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (Test-Path $edgePath) {
    Start-Process -FilePath $edgePath -ArgumentList "--app=http://localhost:1420", "--window-size=1360,860", "--app-id=CityFixDesktop"
} else {
    Start-Process "http://localhost:1420"
}

Write-Host "CityFix Desktop GUI Window launched!" -ForegroundColor Green
