@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Node.js 24 ve npm kurun. & pause & exit /b 1)
call npm ci --ignore-scripts --no-audit --no-fund || (pause & exit /b 1)
call npm ci --prefix desktop --ignore-scripts --no-audit --no-fund || (pause & exit /b 1)
call desktop\Calistir.cmd
