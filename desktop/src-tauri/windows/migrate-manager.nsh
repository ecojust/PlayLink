; Tauri derives both NSIS registry keys from the product name. Adopt the
; registered Manager directory so existing MCP command paths still work.
!define MANAGER_KEY "Software\ecojust\pureTV Manager"
!define MANAGER_UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\pureTV Manager"
!define MUI_CUSTOMFUNCTION_GUIINIT PlayLinkRestoreManagerDirectory
Var ManagerDirectory

Function PlayLinkRestoreManagerDirectory
  StrCpy $ManagerDirectory ""
  ReadRegStr $0 HKCU "${MANAGER_KEY}" ""
  ReadRegStr $1 HKCU "${MANAGER_UNINSTALL_KEY}" "InstallLocation"
  ReadRegStr $2 HKCU "${MANAGER_UNINSTALL_KEY}" "UninstallString"
  ReadRegStr $3 HKCU "${MANAGER_UNINSTALL_KEY}" "Publisher"
  ${If} $0 != ""
  ${AndIf} $1 == '"$0"'
  ${AndIf} $2 == '"$0\uninstall.exe"'
  ${AndIf} $3 == "ecojust"
  ${AndIf} ${FileExists} "$0\puretv-desktop.exe"
    StrCpy $ManagerDirectory $0
    ReadRegStr $1 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PlayLink" "DisplayName"
    ${If} $1 == ""
    ${AndIf} $INSTDIR == "$LOCALAPPDATA\PlayLink"
      StrCpy $INSTDIR $ManagerDirectory
    ${EndIf}
  ${EndIf}
FunctionEnd

!macro NSIS_HOOK_PREINSTALL
  ; Silent installs skip MUI's GUI initialization.
  ${If} ${Silent}
    Call PlayLinkRestoreManagerDirectory
    SetOutPath $INSTDIR
  ${EndIf}
  ; Honor a different directory explicitly selected by the user. Use the
  ; previous installer's update mode to keep the common profile and settings.
  ${If} $ManagerDirectory != ""
  ${AndIf} $ManagerDirectory != $INSTDIR
    ClearErrors
    ExecWait '"$ManagerDirectory\uninstall.exe" /S /UPDATE _?=$ManagerDirectory' $0
    ${If} ${Errors}
    ${OrIf} $0 != 0
    ${OrIf} ${FileExists} "$ManagerDirectory\puretv-desktop.exe"
      SetErrorLevel 2
      Abort "$(unableToUninstall)"
    ${EndIf}
    Delete "$ManagerDirectory\uninstall.exe"
    RMDir "$ManagerDirectory"
  ${EndIf}
!macroend

!macro MigrateManagerShortcut folder
  !insertmacro IsShortcutTarget "${folder}\pureTV Manager.lnk" "$ManagerDirectory\${MAINBINARYNAME}.exe"
  Pop $0
  ${If} $0 = 1
    ${IfNot} ${FileExists} "${folder}\${PRODUCTNAME}.lnk"
      CreateShortcut "${folder}\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
      !insertmacro SetLnkAppUserModelId "${folder}\${PRODUCTNAME}.lnk"
    ${EndIf}
    Delete "${folder}\pureTV Manager.lnk"
  ${EndIf}
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ${If} $ManagerDirectory != ""
    !insertmacro MigrateManagerShortcut "$SMPROGRAMS"
    !insertmacro MigrateManagerShortcut "$DESKTOP"
    DeleteRegKey HKCU "${MANAGER_UNINSTALL_KEY}"
    DeleteRegKey HKCU "${MANAGER_KEY}"
  ${EndIf}
!macroend
