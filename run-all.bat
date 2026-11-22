@echo off
title CityFix Ecosystem Launcher
set PATH=C:\Users\deepa\AppData\Local\Programs\nodejs;C:\Users\deepa\.cargo\bin;%PATH%
cd /d d:\project

echo ========================================================
echo   LAUNCHING CITYFIX ECOSYSTEM
echo   1. Web Portal:        http://localhost:3000
echo   2. Desktop GUI App:   Native App Window (port 1420)
echo ========================================================

start "CityFix Web Server" cmd /k "npm run dev:web"
start "CityFix Desktop Server" cmd /k "npm run dev:desktop:ui"

echo Waiting 5 seconds for services to initialize...
timeout /t 5 /nobreak >nul

echo Launching Desktop GUI Window...
if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
    start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:1420 --window-size=1360,860 --app-id=CityFixDesktop
) else (
    start http://localhost:1420
)

echo Opening Web Portal in browser...
start http://localhost:3000

echo.
echo Both applications are launched!
