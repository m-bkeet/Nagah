@echo off
chcp 65001 >nul
title منصة النجاح - تشغيل سيرفر المعمل المحلي (LAN)
cd /d "%~dp0\.."

echo ========================================================
echo    منصة النجاح - سيرفر المعمل المحلي (سريع وبدون كوتة)
echo ========================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [خطأ] يرجى تثبيت Node.js 20 أو أحدث أولاً من: https://nodejs.org
  pause
  exit /b 1
)

if not exist "server.cjs" (
  echo [تجهيز] جاري بناء الملفات لأول مرة...
  call npm run build
)

set NODE_ENV=production
set PORT=3000
set DEFAULT_APP_PORT=3000

echo روابط أجهزة الطلاب داخل المعمل (نفس شبكة الواي فاي/الراوتر):
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /R /C:"IPv4 Address" /C:"عنوان IPv4"') do (
  for /f "tokens=*" %%b in ("%%a") do (
    echo   -^> http://%%b:3000/?view=kiosk
  )
)
echo.
echo رابط لوحة المدرب على هذا الجهاز:
echo   -^> http://127.0.0.1:3000/
echo.
start "" "http://127.0.0.1:3000/"
node server.cjs
pause
