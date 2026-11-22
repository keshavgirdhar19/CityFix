@echo off
title CityFix Production Unified Server
set PATH=C:\Users\deepa\AppData\Local\Programs\nodejs;C:\Users\deepa\.cargo\bin;%PATH%
cd /d d:\project

echo ========================================================
echo   CITYFIX UNIFIED PRODUCTION SERVER
echo   Connect all apps (Web, Desktop, Android) here:
echo.
echo   1. Local Web:      http://localhost:3000
echo   2. Mobile Phone:   http://10.112.151.33:3000
echo   3. Desktop Client: Double-click CityFix.exe
echo ========================================================

npm run start --workspace=@cityfix/web
pause
