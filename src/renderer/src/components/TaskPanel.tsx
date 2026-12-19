import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { addDays, formatKoreanDate } from '../../../shared/date'
import { useDayShortcuts } from '../useDayShortcuts'
import { DayTasks } from './DayTasks'
import { DdayCards } from './DdayCards'
import { iconButton, outlineButton, Panel } from './ui'

export function TaskPanel({ today, active }: { today: string; active: boolean }) {
  const [date, setDate] = useState(today)
  const previousToday = useRef(today)
  const input = useRef<HTMLInputElement>(null)
  const move = (days: number): void => setDate((current) => addDays(current, days))

  // 오늘을 보고 있었다면 자정이 지났을 때 새 오늘로 따라간다.
  useEffect(() => {
    const previous = previousToday.current
    previousToday.current = today
    setDate((current) => (current === previous ? today : current))
  }, [today])

  useDayShortcuts({ active, input, onMove: move, onToday: () => setDate(today) })

  return (
    <Panel>
      <DdayCards today={today} />
      <div className="flex items-center gap-2">
        <h2 className="text-lg font-bold">{formatKoreanDate(date)}</h2>
        {date === today ? (
          <span className="rounded-md bg-soft px-2 py-0.5 text-xs font-semibold text-primary-deep">
            오늘
          </span>
        ) : (
          <button type="button" onClick={() => setDate(today)} className={outlineButton}>
            오늘로
          </button>
        )}
        <div className="ml-auto flex">
          <button type="button" aria-label="이전 날" className={iconButton} onClick={() => move(-1)}>
            <ChevronLeft size={20} />
          </button>
          <button type="button" aria-label="다음 날" className={iconButton} onClick={() => move(1)}>
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      <DayTasks date={date} inputRef={input} />
    </Panel>
  )
}
