@echo off
set PATH=C:\Users\deepa\AppData\Local\Programs\nodejs;%PATH%
echo ==============================================
echo   CityFix Vercel Production Deployment
echo ==============================================
cd /d "%~dp0\.."
echo Deploying Next.js Web App and Server to Vercel...
npx vercel --prod
pause
