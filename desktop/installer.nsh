; Nagah Desktop NSIS Custom Shortcut Self-Healing Hook
; Cleans any stale All-Users/Public Desktop shortcut left by legacy per-machine installs
; so the active per-user Desktop shortcut (%USERPROFILE%\Desktop\النجاح للتدريب والاستشارات.lnk -> $INSTDIR\Nagah.exe)
; is always the single authoritative shortcut and never triggers Windows "Delete missing shortcut" dialogs.

!macro customHeader
  ; Optional Authenticode Signing: handled cleanly by electron-builder when WINDOWS_CSC_LINK + WINDOWS_CSC_KEY_PASSWORD are set.
  ; Unsigned builds skip signing without error so local/CI builds never break.
!macroend

!macro customInstall
  SetShellVarContext all
  IfFileExists "$DESKTOP\النجاح للتدريب والاستشارات.lnk" 0 +3
    StrCmp "$INSTDIR" "$PROGRAMFILES64\Nagah" +2 0
    Delete "$DESKTOP\النجاح للتدريب والاستشارات.lnk"
  SetShellVarContext current
  SetRebootFlag false
!macroend

!macro customUnInstall
  SetShellVarContext all
  Delete "$DESKTOP\النجاح للتدريب والاستشارات.lnk"
  SetShellVarContext current
  Delete "$DESKTOP\النجاح للتدريب والاستشارات.lnk"
!macroend
