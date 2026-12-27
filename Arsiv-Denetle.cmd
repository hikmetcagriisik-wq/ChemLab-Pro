@echo off
setlocal
cd /d "%~dp0"
if exist node.exe set "PATH=%CD%;%PATH%"
where pwsh.exe >nul 2>&1 || (echo PowerShell 7 gerekli. & pause & exit /b 1)
pwsh.exe -NoProfile -STA -File "%~dp0scripts\select-archive.ps1"
if errorlevel 1 pause
endlocal
