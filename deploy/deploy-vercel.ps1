$ErrorActionPreference = "Stop"
$env:PATH = "C:\Users\deepa\AppData\Local\Programs\nodejs;$env:PATH"
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "   CityFix Vercel Production Deployment" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Set-Location -Path "d:\project"
Write-Host "Deploying Next.js Web App and Server to Vercel..." -ForegroundColor Yellow
& npx vercel --prod
