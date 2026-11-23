@echo off
title CoopOS Standalone Mobile App
cd /d "%~dp0"

echo =========================================================
echo       CoopOS Standalone Mobile Web App (Zero-Server)
echo =========================================================
echo.
echo [1] Finding your local IP address for your phone...
for /f "tokens=4" %%a in ('route print 0.0.0.0 2^>nul ^| findstr "0.0.0.0"') do (
    set LOCAL_IP=%%a
    goto :IP_FOUND
)
:IP_FOUND
echo.
echo =========================================================
echo  [PHONE ACCESS] Open this link on your phone's browser:
echo       http://%LOCAL_IP%:3000/
echo =========================================================
echo.
echo  [LAPTOP ACCESS] Opening on your laptop browser:
echo       http://127.0.0.1:3000/
echo.
echo * Note: This connects directly to your live Neon Cloud PostgreSQL!
echo * ZERO Django server required. Press Ctrl+C to stop.
echo =========================================================
echo.

start http://127.0.0.1:3000/
python -m http.server 3000
