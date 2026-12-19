import { Pencil, Trash2 } from 'lucide-react'
import { type FormEvent, useCallback, useState } from 'react'
import { dateParts, formatKoreanDate } from '../../../shared/date'
import {
  type Dday,
  DDAY_TITLE_MAX,
  type DdayInput,
  ddayStatus,
  formatDday,
  sortDdays
} from '../../../shared/dday'
import { save, useData } from '../store'
import { Empty, field, iconButton, Notice, outlineButton, Panel, primaryButton } from './ui'

const fullDate = (date: string): string => `${dateParts(date).year}년 ${formatKoreanDate(date)}`

export function DdayPanel({ today }: { today: string }) {
  const load = useCallback(() => window.api.ddays.list(), [])
  const { data, loading, error: loadError } = useData(load)
  const [editing, setEditing] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const run = async (request: Parameters<typeof save>[0]): Promise<boolean> => {
    const message = await save(request)
    setError(message)
    return message === null
  }

  return (
    <Panel>
      <h2 className="mb-3 text-lg font-bold">D-day</h2>
      <DdayForm
        initial={{ title: '', targetDate: today, type: 'deadline' }}
        submitLabel="추가"
        onSubmit={(input) => run(window.api.ddays.create(input))}
      />
      <div className="mt-3">
        <Notice message={error ?? loadError} />
      </div>
      {!loading && !loadError && data.length === 0 && (
        <Empty>기다리는 날이나 마감일을 등록해 보세요.</Empty>
      )}
      <ul className="space-y-2">
        {sortDdays(data, today).map((dday) => (
          <li key={dday.id} className="rounded-2xl bg-page p-3">
            {editing === dday.id ? (
              <DdayForm
                initial={{ title: dday.title, targetDate: dday.targetDate, type: dday.type }}
                submitLabel="저장"
                onSubmit={async (input) => {
                  const saved = await run(window.api.ddays.update(dday.id, input))
                  if (saved) setEditing(null)
                  return saved
                }}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <DdayRow
                dday={dday}
                today={today}
                onEdit={() => setEditing(dday.id)}
                onRemove={() => void run(window.api.ddays.remove(dday.id))}
              />
            )}
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function DdayRow(props: { dday: Dday; today: string; onEdit: () => void; onRemove: () => void }) {
  const { dday, today } = props
  const { date, days, years } = ddayStatus(dday, today)
  return (
    <div className="flex items-center gap-1">
      <div className="min-w-0 flex-1 px-1">
        <p className="font-semibold break-words">{dday.title}</p>
        <p className="text-xs text-muted">
          {dday.type === 'anniversary' ? '기념일' : '마감일'} · {fullDate(date)}
          {years > 0 && ` · ${years}주년`}
        </p>
      </div>
      <span
        className={`mx-1 shrink-0 text-lg font-bold ${days < 0 ? 'text-muted' : 'text-primary-deep'}`}
      >
        {formatDday(days)}
      </span>
      <button
        type="button"
        aria-label={`${dday.title} 수정`}
        className={iconButton}
        onClick={props.onEdit}
      >
        <Pencil size={15} />
      </button>
      <button
        type="button"
        aria-label={`${dday.title} 삭제`}
        className={iconButton}
        onClick={props.onRemove}
      >
        <Trash2 size={15} />
      </button>
    </div>
  )
}

function DdayForm(props: {
  initial: DdayInput
  submitLabel: string
  onSubmit: (input: DdayInput) => Promise<boolean>
  onCancel?: () => void
}) {
  const [input, setInput] = useState(props.initial)
  const ready = input.title.trim() !== '' && input.targetDate !== ''

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    if (ready && (await props.onSubmit(input))) setInput(props.initial)
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex shrink-0 flex-wrap gap-2">
      <input
        aria-label="D-day 이름"
        placeholder="예: 크리스마스 파티"
        maxLength={DDAY_TITLE_MAX}
        value={input.title}
        onChange={(event) => setInput({ ...input, title: event.target.value })}
        className={`min-w-0 basis-full ${field}`}
      />
      <select
        aria-label="종류"
        value={input.type}
        onChange={(event) => setInput({ ...input, type: event.target.value as DdayInput['type'] })}
        className={field}
      >
        <option value="deadline">마감일</option>
        <option value="anniversary">기념일 (매년)</option>
      </select>
      <input
        type="date"
        aria-label="날짜"
        min="1900-01-01"
        max="2999-12-31"
        value={input.targetDate}
        onChange={(event) => setInput({ ...input, targetDate: event.target.value })}
        className={`min-w-36 flex-1 ${field}`}
      />
      <button type="submit" disabled={!ready} className={primaryButton}>
        {props.submitLabel}
      </button>
      {props.onCancel && (
        <button type="button" className={outlineButton} onClick={props.onCancel}>
          취소
        </button>
      )}
    </form>
  )
}
