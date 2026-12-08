@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 20 atau lebih baru belum terpasang. & pause & exit /b 1)
if not exist node_modules\ @echo on
if not exist node_modules\ (call npm install || (echo Instalasi dependensi gagal. & pause & exit /b 1))
@echo off
call npm start
pause
