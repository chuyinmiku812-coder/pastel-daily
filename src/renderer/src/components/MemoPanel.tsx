import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { type Memo, MEMO_CONTENT_MAX, MEMO_TITLE_MAX, type MemoInput } from '../../../shared/memo'
import { save, useData } from '../store'
import { Empty, iconButton, Notice, outlineButton, Panel } from './ui'

const SAVE_DELAY_MS = 500
const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
})

const isBlank = ({ title, content }: MemoInput): boolean => !title.trim() && !content.trim()

export function MemoPanel() {
  const load = useCallback(() => window.api.memos.list(), [])
  const { data: memos, loading, error: loadError } = useData(load)
  const [open, setOpen] = useState<Memo | null>(null)
  const [error, setError] = useState<string | null>(null)

  const create = async (): Promise<void> => {
    const result = await window.api.memos.create({ title: '', content: '' })
    if (result.ok) setOpen(result.data)
    setError(result.ok ? null : result.message)
  }

  if (open) return <MemoEditor key={open.id} memo={open} onClose={() => setOpen(null)} />

  return (
    <Panel>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">메모</h2>
        <button
          type="button"
          onClick={() => void create()}
          className="flex items-center gap-1 rounded-xl bg-button px-3 py-2 text-sm font-bold text-white hover:bg-primary-deep"
        >
          <Plus size={16} />새 메모
        </button>
      </div>
      <Notice message={error ?? loadError} />
      {!loading && !loadError && memos.length === 0 && (
        <Empty>아직 메모가 없어요. 떠오른 생각을 적어볼까요?</Empty>
      )}
      <ul className="space-y-2">
        {memos.map((memo) => (
          <li key={memo.id}>
            <button
              type="button"
              onClick={() => setOpen(memo)}
              className="w-full rounded-2xl bg-page px-4 py-3 text-left hover:bg-soft"
            >
              <span className="block truncate font-semibold">
                {memo.title.trim() || memo.content.trim().split('\n')[0] || '빈 메모'}
              </span>
              {memo.title.trim() && memo.content.trim() && (
                <span className="block truncate text-sm text-muted">{memo.content.trim()}</span>
              )}
              <span className="text-xs text-muted">
                {dateFormat.format(new Date(memo.updatedAt))}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function MemoEditor({ memo, onClose }: { memo: Memo; onClose: () => void }) {
  const [draft, setDraft] = useState<MemoInput>({ title: memo.title, content: memo.content })
  const [status, setStatus] = useState('자동 저장')
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  // 아직 저장하지 않은 내용. 저장할 것이 없으면 null이다.
  const pending = useRef<MemoInput | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const flush = useCallback(async (): Promise<boolean> => {
    window.clearTimeout(timer.current)
    const input = pending.current
    if (!input) return true
    pending.current = null
    const message = await save(window.api.memos.update(memo.id, input))
    setError(message)
    if (message === null) {
      if (!pending.current) setStatus('저장됨')
      return true
    }
    // 실패한 내용은 다음 저장 때 다시 시도한다. 그 사이 더 고쳤다면 새 내용이 우선이다.
    pending.current ??= input
    return false
  }, [memo.id])

  const edit = (patch: Partial<MemoInput>): void => {
    const next = { ...draft, ...patch }
    setDraft(next)
    setStatus('저장 중…')
    pending.current = next
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS)
  }

  // 다른 탭으로 가거나 창을 숨기거나 종료할 때, 기다리던 내용을 바로 저장한다.
  useEffect(() => {
    const onLeave = (): void => void flush()
    document.addEventListener('visibilitychange', onLeave)
    window.addEventListener('pagehide', onLeave)
    return () => {
      document.removeEventListener('visibilitychange', onLeave)
      window.removeEventListener('pagehide', onLeave)
      onLeave()
    }
  }, [flush])

  const remove = async (): Promise<void> => {
    window.clearTimeout(timer.current)
    pending.current = null
    const message = await save(window.api.memos.remove(memo.id))
    if (message) setError(message)
    else onClose()
  }

  const close = async (): Promise<void> => {
    // 아무것도 적지 않은 메모는 남기지 않는다.
    if (isBlank(draft)) await remove()
    else if (await flush()) onClose()
  }

  return (
    <Panel>
      <div className="mb-2 flex items-center gap-2">
        <button
          type="button"
          aria-label="메모 목록으로"
          className={iconButton}
          onClick={() => void close()}
        >
          <ArrowLeft size={18} />
        </button>
        <span className="text-xs text-muted" aria-live="polite">
          {error ? '저장하지 못했어요' : status}
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          {confirming ? (
            <>
              <span className="text-xs font-medium">지울까요?</span>
              <button type="button" className={outlineButton} onClick={() => void remove()}>
                지우기
              </button>
              <button type="button" className={outlineButton} onClick={() => setConfirming(false)}>
                취소
              </button>
            </>
          ) : (
            <button
              type="button"
              aria-label="메모 삭제"
              className={iconButton}
              onClick={() => setConfirming(true)}
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>
      <Notice message={error} />
      <input
        aria-label="메모 제목"
        placeholder="제목 (선택)"
        maxLength={MEMO_TITLE_MAX}
        value={draft.title}
        onChange={(event) => edit({ title: event.target.value })}
        className="rounded-lg px-2 py-1 text-lg font-bold outline-none placeholder:text-muted"
      />
      <textarea
        autoFocus
        aria-label="메모 내용"
        placeholder="자유롭게 적어 보세요"
        maxLength={MEMO_CONTENT_MAX}
        value={draft.content}
        onChange={(event) => edit({ content: event.target.value })}
        className="mt-1 min-h-40 flex-1 resize-none rounded-lg outline-none px-2 py-1 text-[15px] leading-relaxed placeholder:text-muted"
      />
    </Panel>
  )
}
