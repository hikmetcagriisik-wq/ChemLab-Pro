@echo off
setlocal
cd /d "%~dp0.."
if exist node.exe (
  node.exe desktop\api-session.js
) else (
  node desktop\api-session.js
)
if errorlevel 1 pause
endlocal
