import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { app, type BrowserWindow, dialog, globalShortcut, Menu, type Tray } from 'electron'
import { TOGGLE_SHORTCUT } from '../shared/settings'
import { BackupRepository } from './backupRepository'
import { BackupService } from './backupService'
import { openDatabase } from './database'
import { DdayRepository } from './ddayRepository'
import { DesktopSettings } from './desktopSettings'
import { registerIpc } from './ipc'
import { MemoRepository } from './memoRepository'
import { SettingsRepository } from './settingsRepository'
import { TaskRepository } from './taskRepository'
import { createTray } from './tray'
import { createMainWindow, isTrustedUrl, showWindow } from './window'

let mainWindow: BrowserWindow | undefined
// 참조를 잃으면 가비지 컬렉션 때 트레이 아이콘이 사라지므로 모듈에 보관한다.
let tray: Tray | undefined
let quitting = false

function openAppDatabase(): DatabaseSync | undefined {
  const dbPath = join(app.getPath('userData'), 'pastel-daily.db')
  try {
    return openDatabase(dbPath)
  } catch (error) {
    // 데이터를 지우거나 새로 만들지 않고, 원본 위치를 알린 뒤 종료한다.
    console.error(error)
    dialog.showErrorBox(
      'Pastel Daily',
      `저장된 데이터를 열지 못했어요. 파일은 그대로 두었습니다.\n\n${dbPath}\n${String(error)}`
    )
    app.quit()
    return undefined
  }
}

/** 닫기(X, Alt+F4)는 종료가 아니라 트레이로 숨긴다. 처음 한 번은 어디로 갔는지 알려준다. */
function hideOnClose(window: BrowserWindow, settings: SettingsRepository): void {
  // Windows를 끄거나 로그아웃할 때는 막지 않고 바로 닫히게 한다.
  window.on('query-session-end', () => {
    quitting = true
  })
  window.on('close', (event) => {
    if (quitting || !tray) return
    event.preventDefault()
    window.hide()
    if (settings.get('trayNoticeShown')) return
    tray.displayBalloon({
      title: 'Pastel Daily는 여기 있어요',
      content: '아이콘을 누르면 다시 열리고, 오른쪽 클릭하면 종료할 수 있어요.'
    })
    settings.set('trayNoticeShown', true)
  })
}

function start(): void {
  const db = openAppDatabase()
  if (!db) return
  app.on('will-quit', () => {
    globalShortcut.unregisterAll()
    db.close()
  })

  if (app.isPackaged) Menu.setApplicationMenu(null)

  const repository = new SettingsRepository(db)
  const window = createMainWindow(repository)
  mainWindow = window

  const shortcutReady = globalShortcut.register(TOGGLE_SHORTCUT, () => {
    // 항상 위라면 포커스가 없어도 이미 보이는 창이므로 숨긴다.
    // 아니라면 다른 창에 가려졌을 수 있으니 먼저 앞으로 가져온다.
    const inView = window.isVisible() && !window.isMinimized()
    if (inView && (window.isAlwaysOnTop() || window.isFocused())) window.hide()
    else showWindow(window)
  })
  const settings = new DesktopSettings(repository, window, shortcutReady)
  registerIpc({
    tasks: new TaskRepository(db),
    memos: new MemoRepository(db),
    ddays: new DdayRepository(db),
    backup: new BackupService(new BackupRepository(db)),
    settings,
    isTrustedUrl
  })
  tray = createTray(window, settings)
  hideOnClose(window, repository)
}

// 두 번 실행하면 새로 띄우지 않고 이미 열린 창을 앞으로 가져온다.
if (app.requestSingleInstanceLock()) {
  app.setAppUserModelId('com.pasteldaily.app')
  app.on('second-instance', () => mainWindow && showWindow(mainWindow))
  app.on('before-quit', () => {
    quitting = true
  })
  app.on('window-all-closed', () => app.quit())
  void app.whenReady().then(start)
} else {
  app.quit()
}
