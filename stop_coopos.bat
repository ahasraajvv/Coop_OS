@echo off
title Stop CoopOS Workstation
cd /d "C:\Users\ahasr\Coop_OS"

echo ===================================================
echo       Stopping CoopOS Farm Workstation
echo ===================================================
echo.

:: Kill processes listening on port 8000
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8000 ^| findstr LISTENING') do (
    echo [CoopOS] Stopping process PID %%a on port 8000...
    taskkill /F /PID %%a >nul 2>&1
)

echo [CoopOS] Workstation server stopped successfully.
ping 127.0.0.1 -n 3 >nul
exit /b 0
