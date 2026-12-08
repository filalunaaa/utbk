@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20.11 atau lebih baru belum terpasang.
  echo Instal Node.js LTS, lalu jalankan file ini kembali.
  pause
  exit /b 1
)

node -e "const [major,minor]=process.versions.node.split('.').map(Number);process.exit(major>20||(major===20&&minor>=11)?0:1)"
if errorlevel 1 (
  echo Versi Node.js terlalu lama. NARO Bridge membutuhkan Node.js 20.11 atau lebih baru.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Menginstal dependensi NARO Bridge...
  call npm install
  if errorlevel 1 (
    echo Instalasi dependensi gagal. Periksa koneksi internet lalu coba lagi.
    pause
    exit /b 1
  )
)

echo.
echo Menjalankan NARO Bridge...
call npm start
pause
