import { z } from 'zod'

export const THEMES = ['pink', 'lavender', 'mint', 'sky'] as const
export type Theme = (typeof THEMES)[number]

/** 화면에 보여주는 설정 상태. */
export interface AppSettings {
  alwaysOnTop: boolean
  launchAtStartup: boolean
  theme: Theme
  /** 다른 프로그램이 이미 쓰는 단축키라면 등록에 실패해 false가 된다. */
  toggleShortcutReady: boolean
}

/** 화면에서 바꿀 수 있는 설정만 허용한다. */
export const settingsPatchSchema = z.strictObject({
  alwaysOnTop: z.boolean().optional(),
  launchAtStartup: z.boolean().optional(),
  theme: z.enum(THEMES).optional()
})

export type SettingsPatch = z.infer<typeof settingsPatchSchema>

export const TOGGLE_SHORTCUT = 'Ctrl+Alt+D'
