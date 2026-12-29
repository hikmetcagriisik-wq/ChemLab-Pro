@echo off
setlocal
cd /d "%~dp0.."
if exist node.exe (
  node.exe desktop\plan-launch.js
) else (
  node desktop\plan-launch.js
)
if errorlevel 1 pause
endlocal
