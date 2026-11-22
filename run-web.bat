@echo off
title CityFix Web Application
set PATH=C:\Users\deepa\AppData\Local\Programs\nodejs;C:\Users\deepa\.cargo\bin;%PATH%
cd /d d:\project

echo ========================================================
echo   CITYFIX - WEB APPLICATION (Next.js 14)
echo   Starting web server on http://localhost:3000...
echo ========================================================

start "CityFix Web Server" /b cmd /c "npm run dev:web"

echo Waiting 5 seconds for Next.js to start...
timeout /t 5 /nobreak >nul

echo Opening CityFix Web Portal in your browser...
start http://localhost:3000

echo.
echo ========================================================
echo   CityFix Web Portal is running at http://localhost:3000
echo   Close this window to stop the server.
echo ========================================================
echo.
pause
