import { app } from 'electron'

const NAME = 'Pastel Daily'

// 설치 전에는 electron.exe로 실행하므로 앱 폴더를 인자로 함께 등록해야 한다.
// 공백이 있는 경로의 따옴표는 Electron이 붙이므로 직접 붙이지 않는다.
const target = { path: process.execPath, args: app.isPackaged ? [] : [app.getAppPath()] }

/**
 * 작업 관리자에서도 바꿀 수 있으므로 DB에 따로 저장하지 않고 Windows의 상태를 그대로 읽는다.
 * name을 직접 지정하면 openAtLogin은 항상 false라서, 등록 목록에서 이름으로 찾는다.
 */
export function isAutoLaunchEnabled(): boolean {
  return app
    .getLoginItemSettings(target)
    .launchItems.some((item) => item.name === NAME && item.enabled)
}

export function setAutoLaunch(enabled: boolean): void {
  app.setLoginItemSettings({ ...target, name: NAME, openAtLogin: enabled, enabled })
  if (isAutoLaunchEnabled() !== enabled) {
    throw new Error('Windows 시작 프로그램 설정이 적용되지 않았습니다.')
  }
}
