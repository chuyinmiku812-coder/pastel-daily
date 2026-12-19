import { ChevronLeft, ChevronRight } from 'lucide-react'
import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { addDays, addMonths, dateParts, formatKoreanDate, monthGrid } from '../../../shared/date'
import type { Task } from '../../../shared/task'
import { useData } from '../store'
import { useDayShortcuts } from '../useDayShortcuts'
import { DayTasks } from './DayTasks'
import { iconButton, Notice, outlineButton, Panel } from './ui'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']
const MAX_DOTS = 4
const ARROW_DAYS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7
}

export function CalendarPanel({ today }: { today: string }) {
  const [selected, setSelected] = useState(today)
  const input = useRef<HTMLInputElement>(null)
  const month = selected.slice(0, 7)
  const days = useMemo(() => monthGrid(`${month}-01`), [month])
  const load = useCallback(
    () => window.api.tasks.list({ from: days[0], to: days[days.length - 1] }),
    [days]
  )
  const { data, error } = useData(load)
  const byDate = useMemo(() => Map.groupBy(data, (task) => task.date), [data])
  const { year, month: monthNumber } = dateParts(selected)

  useDayShortcuts({
    active: true,
    input,
    onMove: (count) => setSelected((current) => addDays(current, count)),
    onToday: () => setSelected(today)
  })

  // 42칸을 Tab으로 하나씩 지나지 않도록, 고른 날짜만 Tab으로 들어가고 안에서는 방향키로 움직인다.
  const grid = useRef<HTMLDivElement>(null)
  const followFocus = useRef(false)
  const onGridKeyDown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey) return
    const step = ARROW_DAYS[event.key]
    if (step) setSelected(addDays(selected, step))
    else if (event.key === 'PageUp') setSelected(addMonths(selected, -1))
    else if (event.key === 'PageDown') setSelected(addMonths(selected, 1))
    else return
    event.preventDefault()
    followFocus.current = true
  }
  useEffect(() => {
    if (!followFocus.current) return
    followFocus.current = false
    grid.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus()
  }, [selected])

  return (
    <Panel>
      <div className="flex items-center gap-2">
        <h2 className="text-lg font-bold">
          {year}년 {monthNumber}월
        </h2>
        {selected !== today && (
          <button type="button" className={outlineButton} onClick={() => setSelected(today)}>
            오늘로
          </button>
        )}
        <div className="ml-auto flex">
          <button
            type="button"
            aria-label="이전 달"
            className={iconButton}
            onClick={() => setSelected(addMonths(selected, -1))}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            aria-label="다음 달"
            className={iconButton}
            onClick={() => setSelected(addMonths(selected, 1))}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div
        ref={grid}
        role="group"
        aria-label="날짜"
        onKeyDown={onGridKeyDown}
        className="mt-2 grid shrink-0 grid-cols-7 text-center"
      >
        {WEEKDAYS.map((weekday, index) => (
          <span
            key={weekday}
            className={`pb-1 text-xs font-semibold ${index === 0 ? 'text-[#C0525F]' : 'text-muted'}`}
          >
            {weekday}
          </span>
        ))}
        {days.map((date, index) => (
          <DayCell
            key={date}
            date={date}
            tasks={byDate.get(date) ?? []}
            inMonth={date.startsWith(month)}
            sunday={index % 7 === 0}
            today={date === today}
            selected={date === selected}
            onSelect={() => setSelected(date)}
          />
        ))}
      </div>
      <Notice message={error} />

      <h3 className="mt-3 border-t border-soft pt-3 font-bold">{formatKoreanDate(selected)}</h3>
      <DayTasks date={selected} inputRef={input} />
    </Panel>
  )
}

function DayCell(props: {
  date: string
  tasks: Task[]
  inMonth: boolean
  sunday: boolean
  today: boolean
  selected: boolean
  onSelect: () => void
}) {
  const { date, tasks, inMonth, sunday, today, selected } = props
  const done = tasks.filter((task) => task.completed).length
  const summary = tasks.length > 0 ? `, 할 일 ${tasks.length}개 중 ${done}개 완료` : ''

  return (
    <button
      type="button"
      aria-label={`${formatKoreanDate(date)}${summary}`}
      aria-pressed={selected}
      tabIndex={selected ? 0 : -1}
      aria-current={today ? 'date' : undefined}
      onClick={props.onSelect}
      className={`mx-auto flex h-10 w-full max-w-14 flex-col items-center justify-center gap-1 rounded-xl text-sm ${
        selected ? 'bg-button font-bold text-white' : 'hover:bg-page'
      } ${today && !selected ? 'font-bold text-primary-deep ring-2 ring-line ring-inset' : ''} ${
        selected || today ? '' : !inMonth ? 'text-xs text-muted' : sunday ? 'text-[#C0525F]' : ''
      }`}
    >
      {Number(date.slice(-2))}
      {/* 할 일 하나가 점 하나. 끝낸 일은 흐리게 보인다. */}
      <span className="flex h-1 gap-0.5" aria-hidden="true">
        {tasks.slice(0, MAX_DOTS).map((task) => (
          <span
            key={task.id}
            className={`size-1 rounded-full ${
              selected ? 'bg-white' : task.category === 'work' ? 'bg-work-ink' : 'bg-primary'
            } ${task.completed ? 'opacity-40' : ''}`}
          />
        ))}
      </span>
    </button>
  )
}
