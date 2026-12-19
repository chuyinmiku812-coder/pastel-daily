import { type FormEvent, type RefObject, useState } from 'react'
import { REPEAT_LABELS, REPEAT_RULES, type RepeatRule } from '../../../shared/repeat'
import { type Category, type CreateTaskInput, type Priority, TITLE_MAX } from '../../../shared/task'
import { PriorityOptions } from './PriorityOptions'
import { field, primaryButton } from './ui'

interface Props {
  inputRef: RefObject<HTMLInputElement | null>
  onCreate: (input: Omit<CreateTaskInput, 'date'>) => Promise<boolean>
}

const select = 'h-11 rounded-xl border border-soft bg-white px-2 text-sm font-medium'

export function TaskForm({ inputRef, onCreate }: Props) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<Category>('personal')
  const [repeat, setRepeat] = useState<RepeatRule | ''>('')
  const [priority, setPriority] = useState<Priority>('normal')
  const [saving, setSaving] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving || !title.trim()) return
    setSaving(true)
    // 저장에 실패하면 입력한 내용을 지우지 않는다.
    if (await onCreate({ title, category, priority, repeatRule: repeat || null })) {
      setTitle('')
      // 다음 할 일까지 실수로 반복되거나 중요해지지 않도록 되돌린다.
      setRepeat('')
      setPriority('normal')
    }
    setSaving(false)
    inputRef.current?.focus()
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex shrink-0 flex-wrap gap-2">
      <select
        aria-label="반복"
        value={repeat}
        onChange={(event) => setRepeat(event.target.value as RepeatRule | '')}
        className={select}
      >
        <option value="">한 번</option>
        {REPEAT_RULES.map((rule) => (
          <option key={rule} value={rule}>
            {REPEAT_LABELS[rule]}
          </option>
        ))}
      </select>
      <select
        aria-label="분류"
        value={category}
        onChange={(event) => setCategory(event.target.value as Category)}
        className={select}
      >
        <option value="personal">개인</option>
        <option value="work">업무</option>
      </select>
      <select
        aria-label="우선순위"
        value={priority}
        onChange={(event) => setPriority(event.target.value as Priority)}
        className={select}
      >
        <PriorityOptions />
      </select>
      <div className="flex min-w-60 flex-1 gap-2">
        <input
          ref={inputRef}
          aria-label="할 일"
          placeholder="할 일 적기"
          maxLength={TITLE_MAX}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={`min-w-0 flex-1 ${field}`}
        />
        <button type="submit" disabled={saving || !title.trim()} className={primaryButton}>
          추가
        </button>
      </div>
    </form>
  )
}
