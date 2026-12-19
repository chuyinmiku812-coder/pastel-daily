import type { ReactNode } from 'react'
import {
  type AppSettings,
  type SettingsPatch,
  type Theme,
  THEMES,
  TOGGLE_SHORTCUT
} from '../../../shared/settings'
import { DataSettings } from './DataSettings'
import { Row } from './SettingsRow'
import { Notice, Panel } from './ui'

interface Props {
  settings: AppSettings | null
  error: string | null
  onUpdate: (patch: SettingsPatch) => void
}

const THEME_LABELS: Record<Theme, string> = {
  pink: '핑크',
  lavender: '라벤더',
  mint: '민트',
  sky: '하늘'
}

const SHORTCUTS = [
  ['할 일 적기', 'Ctrl+N'],
  ['이전 날 / 다음 날', 'Alt+← / Alt+→'],
  ['오늘로', 'Alt+Home'],
  ['달력에서 날짜 고르기', '← ↑ ↓ →']
]

function Switch(props: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={props.label}
      aria-checked={props.checked}
      onClick={() => props.onChange(!props.checked)}
      className={`h-7 w-12 shrink-0 rounded-full p-1 transition-colors ${
        props.checked ? 'bg-primary' : 'bg-off'
      }`}
    >
      <span
        className={`block size-5 rounded-full bg-white shadow-sm transition-transform ${
          props.checked ? 'translate-x-5' : ''
        }`}
      />
    </button>
  )
}

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="shrink-0 rounded-md bg-page px-2 py-1 font-sans text-xs font-semibold text-primary-deep">
      {children}
    </kbd>
  )
}

export function SettingsPanel({ settings, error, onUpdate }: Props) {
  return (
    <Panel>
      <Notice message={error} />

      <h2 className="text-lg font-bold">테마</h2>
      <div role="radiogroup" aria-label="테마" className="mt-2 mb-5 grid grid-cols-4 gap-2">
        {THEMES.map((theme) => (
          <label
            key={theme}
            data-theme={theme}
            className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 border-transparent bg-page py-3 text-xs font-semibold text-ink has-checked:border-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
          >
            <input
              type="radio"
              name="theme"
              className="sr-only"
              checked={settings?.theme === theme}
              onChange={() => onUpdate({ theme })}
            />
            <span className="size-6 rounded-full bg-primary" aria-hidden="true" />
            {THEME_LABELS[theme]}
          </label>
        ))}
      </div>

      <h2 className="text-lg font-bold">창</h2>
      <div className="divide-y divide-soft">
        {settings && (
          <>
            <Row title="항상 위" description="다른 프로그램을 쓸 때도 화면 위에 보여요.">
              <Switch
                label="항상 위에 두기"
                checked={settings.alwaysOnTop}
                onChange={(alwaysOnTop) => onUpdate({ alwaysOnTop })}
              />
            </Row>
            <Row title="Windows 시작 시 실행" description="컴퓨터를 켜면 자동으로 열려요.">
              <Switch
                label="Windows 시작 시 실행"
                checked={settings.launchAtStartup}
                onChange={(launchAtStartup) => onUpdate({ launchAtStartup })}
              />
            </Row>
          </>
        )}
        <Row title="창 위치와 크기" description="옮기거나 조절하면 자동으로 기억해요.">
          <button
            type="button"
            onClick={() => void window.api.window.resetBounds()}
            className="shrink-0 rounded-xl border border-soft px-3 py-2 text-sm font-semibold text-primary-deep hover:bg-page"
          >
            처음 크기로
          </button>
        </Row>
      </div>

      <DataSettings />

      <h2 className="mt-5 text-lg font-bold">단축키</h2>
      <div className="divide-y divide-soft">
        <Row
          title="창 열기 / 숨기기"
          description={
            settings?.toggleShortcutReady === false
              ? '다른 프로그램이 이 단축키를 쓰고 있어요. 트레이 아이콘을 이용해 주세요.'
              : '다른 프로그램을 쓰는 중에도 눌러요.'
          }
        >
          <Key>{TOGGLE_SHORTCUT}</Key>
        </Row>
        {SHORTCUTS.map(([title, keys]) => (
          <Row key={title} title={title}>
            <Key>{keys}</Key>
          </Row>
        ))}
      </div>
    </Panel>
  )
}
