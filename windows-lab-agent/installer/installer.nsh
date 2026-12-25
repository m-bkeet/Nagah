; Nagah Windows Companion NSIS Custom Hooks («نجاح لاب» & «نجاح TR»)
; Registers reversible startup entry without replacing Windows Shell or touching user workspace files

!macro customInstall
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${APP_ID}" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}"'
  nsExec::ExecToLog 'powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\resources\scripts\install-service.ps1" -InstallDir "$INSTDIR" -ExeName "${APP_EXECUTABLE_FILENAME}"'
!macroend

!macro customUnInstall
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${APP_ID}"
  DeleteRegValue HKLM "Software\Microsoft\Windows\CurrentVersion\Run" "NagahLabAgentUI"
  nsExec::ExecToLog 'powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\resources\scripts\uninstall-service.ps1" -ProcessName "${PRODUCT_NAME}"'
!macroend
