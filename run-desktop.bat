@echo off
title CityFix Desktop GUI Application
set PATH=C:\Users\deepa\AppData\Local\Programs\nodejs;C:\Users\deepa\.cargo\bin;%PATH%
cd /d d:\project

echo ========================================================
echo   CITYFIX - DESKTOP GUI APPLICATION
echo   Starting desktop service on http://localhost:1420...
echo ========================================================

start "CityFix Desktop Engine" /b cmd /c "npm run dev:desktop:ui"

echo Waiting 3 seconds for desktop server to start...
timeout /t 3 /nobreak >nul

echo Launching Desktop Window...
if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
    start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:1420 --window-size=1360,860 --app-id=CityFixDesktop
) else (
    start http://localhost:1420
)

echo.
echo ========================================================
echo   CityFix Desktop GUI Window is now open!
echo   Close this terminal when you are done.
echo ========================================================
echo.
pause
