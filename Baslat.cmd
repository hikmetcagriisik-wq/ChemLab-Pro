@echo off
setlocal
cd /d "%~dp0"
if exist node.exe (
  node.exe desktop\start.js --offline
) else (
  node desktop\start.js --offline
)
if errorlevel 1 pause
endlocal
