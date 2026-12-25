@echo off
chcp 65001 >nul
title إنشاء اختصار سطح المكتب — نجاح — تشغيل المعمل
cd /d "%~dp0\.."

set "SHORTCUT_PATH=%USERPROFILE%\Desktop\نجاح — تشغيل المعمل.lnk"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws=New-Object -ComObject WScript.Shell; $s=$ws.CreateShortcut('%SHORTCUT_PATH%'); $s.TargetPath='%CD%\scripts\start-local-lab.bat'; $s.WorkingDirectory='%CD%'; $ico='%CD%\desktop\icon.ico'; if(Test-Path $ico){$s.IconLocation=$ico}; $s.Description='تشغيل سيرفر المعمل المحلي لمنصة النجاح'; $s.Save()"

if exist "%SHORTCUT_PATH%" (
  echo [تم] تم إنشاء اختصار سطح المكتب باسم: نجاح — تشغيل المعمل
) else (
  echo [خطأ] تعذر إنشاء الاختصار على سطح المكتب.
)
pause
