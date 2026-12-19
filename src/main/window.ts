import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { app, BrowserWindow, screen } from 'electron'
import iconPath from '../../resources/icon.png?asset'
import type { Theme } from '../shared/settings'
import type { SettingsRepository } from './settingsRepository'
import { defaultBounds, MIN_SIZE, resolveBounds } from './windowBounds'

const INDEX_HTML = join(__dirname, '../renderer/index.html')
const DEV_URL = app.isPackaged ? undefined : process.env['ELECTRON_RENDERER_URL']
const SAVE_DELAY_MS = 400
const CRASH_WINDOW_MS = 10_000

/** 화면이 그려지기 전에 보이는 배경색. styles.css의 --color-page와 맞춘다. */
const BACKGROUNDS: Record<Theme, string> = {
  pink: '#F9EFF1',
  lavender: '#F3F0FA',
  mint: '#EEF7F3',
  sky: '#EEF4FA'
}

export function isTrustedUrl(url: string): boolean {
  try {
    const target = new URL(url)
    if (DEV_URL) return target.origin === new URL(DEV_URL).origin
    target.hash = ''
    target.search = ''
    return target.href === pathToFileURL(INDEX_HTML).href
  } catch {
    return false
  }
}

export function createMainWindow(settings: SettingsRepository): BrowserWindow {
  const primary = screen.getPrimaryDisplay()
  const others = screen.getAllDisplays().filter((display) => display.id !== primary.id)
  const window = new BrowserWindow({
    ...resolveBounds(settings.get('windowBounds'), [
      primary.workArea,
      ...others.map((display) => display.workArea)
    ]),
    minWidth: MIN_SIZE.width,
    minHeight: MIN_SIZE.height,
    frame: false,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: settings.get('alwaysOnTop'),
    show: false,
    title: 'Pastel Daily',
    icon: iconPath,
    backgroundColor: BACKGROUNDS[settings.get('theme')],
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  window.once('ready-to-show', () => window.show())
  rememberBounds(window, settings)

  // 로컬 앱이므로 새 창, 외부 이동, 카메라 같은 권한은 모두 막는다.
  const { webContents } = window
  webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  webContents.on('will-navigate', (event) => {
    if (!isTrustedUrl(event.url)) event.preventDefault()
  })
  webContents.session.setPermissionRequestHandler((_contents, _permission, callback) =>
    callback(false)
  )

  reloadAfterCrash(window)

  void (DEV_URL ? window.loadURL(DEV_URL) : window.loadFile(INDEX_HTML))
  return window
}

/** 화면 프로세스가 죽으면 다시 불러온다. 곧바로 또 죽으면 무한 반복하지 않도록 멈춘다. */
function reloadAfterCrash(window: BrowserWindow): void {
  let lastCrash = -Infinity
  window.webContents.on('render-process-gone', (_event, { reason }) => {
    if (reason === 'clean-exit') return
    console.error('화면이 중단되었습니다:', reason)
    const now = performance.now()
    if (now - lastCrash > CRASH_WINDOW_MS) window.webContents.reload()
    lastCrash = now
  })
}

export function showWindow(window: BrowserWindow): void {
  if (window.isMinimized()) window.restore()
  window.show()
  window.focus()
}

export function resetWindowBounds(window: BrowserWindow): void {
  window.setBounds(defaultBounds(screen.getDisplayMatching(window.getBounds()).workArea))
}

/** 드래그하는 동안 계속 저장하지 않도록, 움직임이 멈춘 뒤와 창을 닫을 때 저장한다. */
function rememberBounds(window: BrowserWindow, settings: SettingsRepository): void {
  let timer: NodeJS.Timeout | undefined
  const save = (): void => {
    clearTimeout(timer)
    try {
      settings.set('windowBounds', window.getNormalBounds())
    } catch (error) {
      // 위치를 저장하지 못해도 할 일 관리는 계속할 수 있어야 한다.
      console.error(error)
    }
  }
  const schedule = (): void => {
    clearTimeout(timer)
    timer = setTimeout(save, SAVE_DELAY_MS)
  }
  window.on('move', schedule)
  window.on('resize', schedule)
  window.on('close', save)
  window.on('closed', () => clearTimeout(timer))
}
