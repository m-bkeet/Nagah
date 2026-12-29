@echo off
chcp 65001 >nul
title نجاح — تشغيل المعمل المحلي (LAN)
cd /d "%~dp0\.."

echo ========================================================
echo    منصة النجاح - تشغيل سيرفر المعمل المحلي (LAN)
echo ========================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [خطأ] لم يتم العثور على Node.js 20 أو أحدث على هذا الجهاز.
  echo يرجى تثبيته أولاً من: https://nodejs.org
  pause
  exit /b 1
)

if not exist "server.cjs" (
  echo [تجهيز] ملف server.cjs غير موجود — جاري بناء المنصة لأول مرة...
  call npm run build
  if errorlevel 1 (
    echo [خطأ] تعذر إتمام البناء. تأكد من تثبيت الحزم عبر npm install.
    pause
    exit /b 1
  )
)

set NODE_ENV=production
set PORT=3000
set DEFAULT_APP_PORT=3000

REM إنشاء اختصار سطح المكتب «نجاح — تشغيل المعمل» إذا لم يكن موجوداً
set "SHORTCUT_PATH=%USERPROFILE%\Desktop\نجاح — تشغيل المعمل.lnk"
if not exist "%SHORTCUT_PATH%" (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws=New-Object -ComObject WScript.Shell; $s=$ws.CreateShortcut('%SHORTCUT_PATH%'); $s.TargetPath='%~f0'; $s.WorkingDirectory='%CD%'; $ico='%CD%\desktop\icon.ico'; if(Test-Path $ico){$s.IconLocation=$ico}; $s.Description='تشغيل سيرفر المعمل المحلي لمنصة النجاح'; $s.Save()" >nul 2>nul
  if exist "%SHORTCUT_PATH%" echo [تم] إنشاء اختصار سطح المكتب: نجاح — تشغيل المعمل
)

echo روابط أجهزة الطلاب داخل المعمل (نفس شبكة الواي فاي/الراوتر):
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /R /C:"IPv4 Address" /C:"عنوان IPv4"') do (
  for /f "tokens=*" %%b in ("%%a") do (
    echo   -^> http://%%b:3000/lab
  )
)
echo.
echo رابط الإدارة والمدرب على هذا الجهاز:
echo   -^> http://127.0.0.1:3000/
echo.

REM منع تشغيل نسختين متعارضتين على المنفذ 3000 بدون قتل أي عملية أخرى على الجهاز
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/api/settings' -TimeoutSec 2 -UseBasicParsing; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>nul
if not errorlevel 1 (
  echo [معلومات] سيرفر المعمل يعمل بالفعل على المنفذ 3000. سيتم فتح البوابة مباشرة...
  start "" "http://127.0.0.1:3000/lab"
  exit /b 0
)

start "" "http://127.0.0.1:3000/"
node server.cjs
if errorlevel 1 (
  echo.
  echo [تنبيه] توقف السيرفر أو فشل التشغيل على المنفذ 3000. تأكد من عدم إشغال المنفذ 3000 بتطبيق آخر.
  pause
)
