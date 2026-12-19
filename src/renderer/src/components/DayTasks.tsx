import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import { formatKoreanDate } from '../../../shared/date'
import type { CreateTaskInput } from '../../../shared/task'
import { save, useData } from '../store'
import { TaskForm } from './TaskForm'
import { TaskItem } from './TaskItem'
import { Notice } from './ui'

const timeFormat = new Intl.DateTimeFormat('ko-KR', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
})

interface Props {
  date: string
  inputRef: RefObject<HTMLInputElement | null>
}

/** 하루치 할 일: 진행률, 목록, 입력창. 할 일 탭과 달력 탭이 함께 쓴다. */
export function DayTasks({ date, inputRef }: Props) {
  const load = useCallback(() => window.api.tasks.list({ from: date, to: date }), [date])
  const { data: tasks, loading, error: loadError } = useData(load)
  const [notice, setNotice] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<Date | null>(null)

  const list = useRef<HTMLUListElement>(null)

  useEffect(() => setNotice(null), [date])

  const run = async (request: Parameters<typeof save>[0]): Promise<boolean> => {
    const message = await save(request)
    setNotice(message)
    if (message === null) setSavedAt(new Date())
    return message === null
  }

  const create = async (input: Omit<CreateTaskInput, 'date'>): Promise<boolean> => {
    const request = window.api.tasks.create({ ...input, date })
    const saved = await run(request)
    const result = await request
    if (result.ok && result.data.date !== date) {
      setNotice(`'${result.data.title}' 일정은 ${formatKoreanDate(result.data.date)}부터 시작해요.`)
    }
    return saved
  }

  const done = tasks.filter((task) => task.completed).length
  const percent = tasks.length === 0 ? 0 : Math.round((done / tasks.length) * 100)

  return (
    <>
      <p className="mt-2 text-sm text-muted">
        {tasks.length}개 중 {done}개 완료
      </p>
      <div
        role="progressbar"
        aria-label="완료율"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-1.5 h-1.5 shrink-0 overflow-hidden rounded-full bg-soft"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>

      <ul
        ref={list}
        tabIndex={-1}
        aria-label="할 일 목록"
        className="-mx-2 my-3 min-h-20 flex-1 overflow-y-auto px-2 outline-none"
      >
        {tasks.map((task) => (
          <TaskItem
            key={`${task.id} ${task.date}`}
            task={task}
            onUpdate={(patch) => run(window.api.tasks.update(task.id, patch))}
            onComplete={(completed) =>
              run(window.api.tasks.setCompleted(task.id, task.date, completed))
            }
            onRemove={async (scope) => {
              const removed = await run(window.api.tasks.remove(task.id, task.date, scope))
              // 지운 버튼과 함께 포커스가 사라지지 않게 목록으로 옮긴다.
              if (removed) list.current?.focus()
              return removed
            }}
          />
        ))}
        {!loading && !loadError && tasks.length === 0 && (
          <li className="grid h-full min-h-16 place-items-center text-center text-sm text-muted">
            아직 할 일이 없어요. 아래에 하나 적어볼까요?
          </li>
        )}
      </ul>

      <Notice message={loadError} />
      <Notice message={notice} onClose={() => setNotice(null)} />
      <TaskForm inputRef={inputRef} onCreate={create} />

      <p role="status" className="mt-3 flex items-center gap-1.5 text-xs text-muted">
        <span className="size-2 rounded-full bg-[#7DBB8A]" aria-hidden="true" />
        {savedAt ? `저장됨 · ${timeFormat.format(savedAt)}` : '자동 저장'}
      </p>
    </>
  )
}
