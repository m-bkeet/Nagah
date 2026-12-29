; Nagah Desktop NSIS Custom Shortcut Self-Healing Hook
; Cleans any stale All-Users/Public Desktop shortcut left by legacy per-machine installs
; so the active per-user Desktop shortcut (%USERPROFILE%\Desktop\النجاح للتدريب والاستشارات.lnk -> $INSTDIR\Nagah.exe)
; is always the single authoritative shortcut and never triggers Windows "Delete missing shortcut" dialogs.

!macro customInstall
  SetShellVarContext all
  IfFileExists "$DESKTOP\النجاح للتدريب والاستشارات.lnk" 0 +3
    StrCmp "$INSTDIR" "$PROGRAMFILES64\Nagah" +2 0
    Delete "$DESKTOP\النجاح للتدريب والاستشارات.lnk"
  SetShellVarContext current
!macroend

!macro customUnInstall
  SetShellVarContext all
  Delete "$DESKTOP\النجاح للتدريب والاستشارات.lnk"
  SetShellVarContext current
  Delete "$DESKTOP\النجاح للتدريب والاستشارات.lnk"
!macroend
