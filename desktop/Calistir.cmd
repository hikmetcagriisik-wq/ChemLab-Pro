@echo off
cd /d "%~dp0.."
if exist node.exe (node.exe desktop\start.js) else (node desktop\start.js)
if errorlevel 1 pause
