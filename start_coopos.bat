@echo off
title CoopOS Commercial Poultry Farm Workstation
cd /d "C:\Users\ahasr\Coop_OS"

echo ===================================================
echo     CoopOS Commercial Poultry Farm Workstation
echo ===================================================
echo.

:: 1. Check if server is already running on port 8000
netstat -ano | findstr :8000 | findstr LISTENING >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [CoopOS] Workstation is already running on port 8000.
    echo [CoopOS] Opening workstation in browser...
    start http://127.0.0.1:8000/
    timeout /t 2 >nul
    exit /b 0
)

echo [CoopOS] Starting farm workstation server in background...

:: 2. Launch Django server in background
start "CoopOS Server" /min "%~dp0venv\Scripts\python.exe" "%~dp0manage.py" runserver 127.0.0.1:8000 --noreload

:: 3. Dynamic health check: wait for server to become responsive (up to 15 seconds)
echo [CoopOS] Initializing workstation services...
set /a attempts=0
:WAIT_LOOP
set /a attempts+=1
if %attempts% gtr 15 goto LAUNCH_BROWSER

ping 127.0.0.1 -n 2 >nul
netstat -ano | findstr :8000 | findstr LISTENING >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [CoopOS] Server is ready on port 8000!
    goto LAUNCH_BROWSER
)
goto WAIT_LOOP

:LAUNCH_BROWSER
start http://127.0.0.1:8000/
timeout /t 2 >nul
exit /b 0
