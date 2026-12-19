import { useReducer, useState } from 'react'
import { calculate, INITIAL_CALCULATOR } from '../../shared/calculator'
import type { AppSettings } from '../../shared/settings'
import { CalculatorPanel } from './components/CalculatorPanel'
import { CalendarPanel } from './components/CalendarPanel'
import { DdayPanel } from './components/DdayPanel'
import { Header } from './components/Header'
import { MemoPanel } from './components/MemoPanel'
import { SettingsPanel } from './components/SettingsPanel'
import { TabBar, type TabId } from './components/TabBar'
import { TaskPanel } from './components/TaskPanel'
import { useSettings } from './useSettings'
import { useToday } from './useToday'

export function App({ initialSettings }: { initialSettings: AppSettings | null }) {
  const today = useToday()
  const [tab, setTab] = useState<TabId>('tasks')
  // 다른 탭에 다녀와도 계산하던 값이 남도록 여기서 들고 있는다.
  const [calculator, pressKey] = useReducer(calculate, INITIAL_CALCULATOR)
  const { settings, error, update } = useSettings(initialSettings)

  return (
    <div className="flex h-full flex-col gap-3 border border-soft p-4">
      <Header
        today={today}
        pinned={settings?.alwaysOnTop ?? false}
        onTogglePin={() => void update({ alwaysOnTop: !settings?.alwaysOnTop })}
      />
      <TabBar current={tab} onSelect={setTab} />
      {/* 탭을 오가도 적던 내용과 보던 날짜가 남도록 할 일 화면은 숨기기만 한다. */}
      <div className={tab === 'tasks' ? 'contents' : 'hidden'}>
        <TaskPanel today={today} active={tab === 'tasks'} />
      </div>
      {tab === 'calendar' && <CalendarPanel today={today} />}
      {tab === 'memo' && <MemoPanel />}
      {tab === 'dday' && <DdayPanel today={today} />}
      {tab === 'calculator' && <CalculatorPanel state={calculator} onKey={pressKey} />}
      {tab === 'settings' && (
        <SettingsPanel settings={settings} error={error} onUpdate={(patch) => void update(patch)} />
      )}
    </div>
  )
}
