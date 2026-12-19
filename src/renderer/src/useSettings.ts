import { useEffect, useState } from 'react'
import type { AppSettings, SettingsPatch, Theme } from '../../shared/settings'

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset['theme'] = theme
}

export function useSettings(initial: AppSettings | null) {
  const [settings, setSettings] = useState(initial)
  const [error, setError] = useState<string | null>(
    initial ? null : '설정을 불러오지 못했어요. 앱을 다시 실행해 주세요.'
  )

  useEffect(() => window.api.settings.onChange(setSettings), [])
  useEffect(() => {
    if (settings) applyTheme(settings.theme)
  }, [settings])

  const update = async (patch: SettingsPatch): Promise<void> => {
    const result = await window.api.settings.update(patch)
    setError(result.ok ? null : result.message)
    if (result.ok) setSettings(result.data)
  }

  return { settings, error, update }
}
