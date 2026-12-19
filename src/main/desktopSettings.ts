import type { BrowserWindow } from 'electron'
import { CHANNELS } from '../shared/api'
import type { AppSettings, SettingsPatch } from '../shared/settings'
import { isAutoLaunchEnabled, setAutoLaunch } from './autoLaunch'
import type { SettingsRepository } from './settingsRepository'

/** 설정을 바꾸는 유일한 통로. 화면과 트레이 어디서 바꿔도 양쪽이 같은 상태를 보게 한다. */
export class DesktopSettings {
  private readonly listeners: Array<() => void> = []

  constructor(
    private readonly repository: SettingsRepository,
    private readonly window: BrowserWindow,
    private readonly toggleShortcutReady: boolean
  ) {}

  get(): AppSettings {
    return {
      alwaysOnTop: this.window.isAlwaysOnTop(),
      launchAtStartup: isAutoLaunchEnabled(),
      theme: this.repository.get('theme'),
      toggleShortcutReady: this.toggleShortcutReady
    }
  }

  update(patch: SettingsPatch): AppSettings {
    if (patch.launchAtStartup !== undefined) setAutoLaunch(patch.launchAtStartup)
    if (patch.alwaysOnTop !== undefined) {
      this.repository.set('alwaysOnTop', patch.alwaysOnTop)
      this.window.setAlwaysOnTop(patch.alwaysOnTop)
    }
    if (patch.theme !== undefined) this.repository.set('theme', patch.theme)
    const settings = this.get()
    this.window.webContents.send(CHANNELS.settingsChanged, settings)
    for (const listener of this.listeners) listener()
    return settings
  }

  onChange(listener: () => void): void {
    this.listeners.push(listener)
  }
}
