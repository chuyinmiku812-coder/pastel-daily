; 앱을 지울 때 "Windows 시작 시 실행" 등록도 함께 지운다.
; 업데이트할 때도 이전 버전 삭제 과정이 실행되므로, 그때는 설정을 유지한다.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Pastel Daily"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "Pastel Daily"
  ${endIf}
!macroend
