import { ArrowDown, ArrowUp, Check, ChevronsRight, Pencil, Repeat, Star, Trash2, X } from 'lucide-react'
import { type FormEvent, useRef, useState } from 'react'
import { addDays } from '../../../shared/date'
import { REPEAT_LABELS } from '../../../shared/repeat'
import {
  type Category,
  type Priority,
  type RemoveScope,
  type Task,
  TITLE_MAX,
  type UpdateTaskInput
} from '../../../shared/task'
import { PriorityOptions } from './PriorityOptions'
import { iconButton, outlineButton } from './ui'

interface Props {
  task: Task
  onUpdate: (patch: UpdateTaskInput) => Promise<boolean>
  onComplete: (completed: boolean) => Promise<boolean>
  onRemove: (scope: RemoveScope) => Promise<boolean>
}

const CATEGORY = {
  personal: { label: '개인', style: 'bg-soft text-primary-deep' },
  work: { label: '업무', style: 'bg-work text-work-ink' }
} satisfies Record<Category, { label: string; style: string }>

export function TaskItem({ task, onUpdate, onComplete, onRemove }: Props) {
  const [mode, setMode] = useState<'view' | 'edit' | 'remove'>('view')
  // 수정이나 삭제 확인을 닫으면, 키보드 포커스를 원래 누른 버튼으로 돌려놓는다.
  const returnFocus = useRef<'edit' | 'remove' | null>(null)
  const open = (next: 'edit' | 'remove'): void => setMode(next)
  const close = (): void => {
    returnFocus.current = mode === 'view' ? null : mode
    setMode('view')
  }
  const focusOnReturn =
    (button: 'edit' | 'remove') =>
    (element: HTMLButtonElement | null): void => {
      if (!element || returnFocus.current !== button) return
      returnFocus.current = null
      element.focus()
    }

  if (mode === 'edit') return <TaskEditor task={task} onSave={onUpdate} onClose={close} />

  return (
    <li className="py-1">
      <div className="flex min-h-10 items-center gap-1">
        <button
          type="button"
          role="checkbox"
          aria-checked={task.completed}
          aria-label={`${task.title} 완료`}
          onClick={() => void onComplete(!task.completed)}
          className={`mr-2 grid size-7 shrink-0 place-items-center rounded-lg border-2 transition-colors ${
            task.completed ? 'border-primary bg-primary text-white' : 'border-line hover:bg-page'
          }`}
        >
          {task.completed && <Star size={14} fill="currentColor" />}
        </button>
        <div className="min-w-0 flex-1">
          <p
            className={`text-[15px] break-words select-text ${
              task.completed ? 'text-muted line-through' : ''
            }`}
          >
            {task.title}
          </p>
          {(task.repeatRule || task.priority !== 'normal') && (
            <p className="flex items-center gap-2 text-xs text-muted">
              {task.priority === 'high' && (
                <span className="flex items-center gap-0.5 font-semibold text-primary-deep">
                  <ArrowUp size={12} aria-hidden="true" />
                  중요
                </span>
              )}
              {task.priority === 'low' && (
                <span className="flex items-center gap-0.5">
                  <ArrowDown size={12} aria-hidden="true" />
                  여유
                </span>
              )}
              {task.repeatRule && (
                <span className="flex items-center gap-1">
                  <Repeat size={11} aria-hidden="true" />
                  {REPEAT_LABELS[task.repeatRule]}
                </span>
              )}
            </p>
          )}
        </div>
        <span
          className={`mx-1 shrink-0 rounded-md px-1.5 py-0.5 text-xs font-semibold ${CATEGORY[task.category].style}`}
        >
          {CATEGORY[task.category].label}
        </span>
        {!task.completed && !task.repeatRule && (
          <button
            type="button"
            aria-label={`${task.title} 다음 날로 미루기`}
            title="다음 날로 미루기"
            className={iconButton}
            onClick={() => void onUpdate({ date: addDays(task.date, 1) })}
          >
            <ChevronsRight size={16} />
          </button>
        )}
        <button
          type="button"
          aria-label={`${task.title} 수정`}
          title="수정"
          className={iconButton}
          ref={focusOnReturn('edit')}
          onClick={() => open('edit')}
        >
          <Pencil size={15} />
        </button>
        <button
          type="button"
          aria-label={`${task.title} 삭제`}
          title="삭제"
          className={iconButton}
          ref={focusOnReturn('remove')}
          onClick={() => (task.repeatRule ? open('remove') : void onRemove('one'))}
        >
          <Trash2 size={15} />
        </button>
      </div>
      {mode === 'remove' && (
        <div
          role="group"
          aria-label="반복 일정 삭제"
          className="mt-1 flex flex-wrap items-center gap-1.5 rounded-xl bg-page p-2"
        >
          <span className="mr-auto text-xs font-medium">어디까지 지울까요?</span>
          <button type="button" className={outlineButton} onClick={() => void onRemove('one')}>
            이 날만
          </button>
          <button
            type="button"
            className={outlineButton}
            onClick={() => void onRemove('following')}
          >
            이 날부터 모두
          </button>
          <button type="button" className={outlineButton} onClick={close}>
            취소
          </button>
        </div>
      )}
    </li>
  )
}

function TaskEditor(props: { task: Task; onSave: Props['onUpdate']; onClose: () => void }) {
  const [title, setTitle] = useState(props.task.title)
  const [category, setCategory] = useState(props.task.category)
  const [priority, setPriority] = useState(props.task.priority)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (title.trim() && (await props.onSave({ title, category, priority }))) props.onClose()
  }

  return (
    <li className="py-1">
      <form
        onSubmit={(event) => void submit(event)}
        onKeyDown={(event) => {
          // 한글 조합을 취소하는 Esc까지 편집 취소로 처리하지 않는다.
          if (event.key === 'Escape' && !event.nativeEvent.isComposing) props.onClose()
        }}
        className="rounded-xl bg-page p-1"
      >
        <input
          autoFocus
          aria-label="할 일 수정"
          maxLength={TITLE_MAX}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="h-9 w-full rounded-lg bg-white px-2 text-[15px]"
        />
        <div className="mt-1 flex items-center gap-1">
          <select
            aria-label="분류 수정"
            value={category}
            onChange={(event) => setCategory(event.target.value as Category)}
            className="h-8 rounded-lg bg-white px-1 text-sm"
          >
            <option value="personal">개인</option>
            <option value="work">업무</option>
          </select>
          <select
            aria-label="우선순위 수정"
            value={priority}
            onChange={(event) => setPriority(event.target.value as Priority)}
            className="mr-auto h-8 rounded-lg bg-white px-1 text-sm"
          >
            <PriorityOptions />
          </select>
          <button
            type="submit"
            aria-label="수정 저장"
            disabled={!title.trim()}
            className={iconButton}
          >
            <Check size={17} />
          </button>
          <button
            type="button"
            aria-label="수정 취소"
            className={iconButton}
            onClick={props.onClose}
          >
            <X size={17} />
          </button>
        </div>
        {props.task.repeatRule && (
          <p className="px-2 pt-1 text-xs text-muted">반복되는 모든 날짜에 적용돼요.</p>
        )}
      </form>
    </li>
  )
}
