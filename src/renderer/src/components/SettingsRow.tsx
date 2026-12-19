import type { ReactNode } from 'react'

export function Row(props: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center gap-4 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium">{props.title}</p>
        {props.description && (
          <p className="text-xs break-keep text-muted">{props.description}</p>
        )}
      </div>
      {props.children}
    </div>
  )
}
