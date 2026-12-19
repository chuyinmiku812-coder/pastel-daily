import { app, type BrowserWindow, dialog, Menu, nativeImage, Tray } from 'electron'
import iconPath from '../../resources/icon.png?asset'
import type { SettingsPatch } from '../shared/settings'
import type { DesktopSettings } from './desktopSettings'
import { showWindow } from './window'

export function createTray(window: BrowserWindow, settings: DesktopSettings): Tray {
  const icon = nativeImage
    .createFromPath(iconPath)
    .resize({ width: 32, height: 32, quality: 'best' })
  const tray = new Tray(icon)
  tray.setToolTip('Pastel Daily')

  const change = (patch: SettingsPatch): void => {
    try {
      settings.update(patch)
    } catch (error) {
      console.error(error)
      dialog.showErrorBox('Pastel Daily', '설정을 바꾸지 못했어요.')
      refresh()
    }
  }

  const refresh = (): void => {
    const { alwaysOnTop, launchAtStartup } = settings.get()
    tray.setContextMenu(
      Menu.buildFromTemplate([
        window.isVisible()
          ? { label: '숨기기', click: () => window.hide() }
          : { label: '열기', click: () => showWindow(window) },
        { type: 'separator' },
        {
          label: '항상 위',
          type: 'checkbox',
          checked: alwaysOnTop,
          click: () => change({ alwaysOnTop: !alwaysOnTop })
        },
        {
          label: 'Windows 시작 시 실행',
          type: 'checkbox',
          checked: launchAtStartup,
          click: () => change({ launchAtStartup: !launchAtStartup })
        },
        { type: 'separator' },
        { label: '종료', click: () => app.quit() }
      ])
    )
  }

  refresh()
  settings.onChange(refresh)
  window.on('show', refresh)
  window.on('hide', refresh)
  tray.on('click', () => {
    if (window.isVisible() && !window.isMinimized()) window.hide()
    else showWindow(window)
  })
  return tray
}
