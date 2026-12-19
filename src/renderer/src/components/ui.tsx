import { X } from 'lucide-react'
import type { ReactNode } from 'react'

export const iconButton =
  'grid size-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-soft hover:text-primary-deep disabled:opacity-40'
export const outlineButton =
  'shrink-0 rounded-lg border border-soft px-2.5 py-1 text-xs font-semibold text-primary-deep hover:bg-page'
export const primaryButton =
  'h-11 shrink-0 rounded-xl bg-button px-4 text-sm font-bold text-white transition-colors hover:bg-primary-deep disabled:opacity-50'
export const field =
  'h-11 rounded-xl border border-soft bg-white px-3 text-sm placeholder:text-muted'

export function Panel({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-3xl bg-white p-5 shadow-lg shadow-primary/10">
      {children}
    </main>
  )
}

/** 오류와 안내를 보여주는 한 줄 알림. */
export function Notice(props: { message: string | null; onClose?: () => void }) {
  if (!props.message) return null
  return (
    <div
      role="alert"
      className="mb-2 flex shrink-0 items-center gap-2 rounded-xl bg-soft px-3 py-2 text-sm break-keep"
    >
      <span className="flex-1">{props.message}</span>
      {props.onClose && (
        <button type="button" aria-label="알림 닫기" onClick={props.onClose}>
          <X size={16} />
        </button>
      )}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="grid min-h-24 flex-1 place-items-center text-center text-sm break-keep text-muted">
      {children}
    </p>
  )
}
