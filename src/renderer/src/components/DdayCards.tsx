import { useCallback } from 'react'
import { ddayStatus, formatDday, sortDdays } from '../../../shared/dday'
import { useData } from '../store'

/** 할 일 화면 위에 가장 가까운 D-day를 두 개까지 보여준다. 낮은 창에서는 할 일에 자리를 양보한다. */
export function DdayCards({ today }: { today: string }) {
  const load = useCallback(() => window.api.ddays.list(), [])
  const { data } = useData(load)
  const upcoming = sortDdays(data, today)
    .filter((dday) => ddayStatus(dday, today).days >= 0)
    .slice(0, 2)
  if (upcoming.length === 0) return null

  return (
    <div className="mb-4 flex shrink-0 gap-2 [@media(max-height:640px)]:hidden">
      {upcoming.map((dday) => (
        <div key={dday.id} className="min-w-0 flex-1 rounded-xl bg-soft px-3 py-2">
          <p className="truncate text-xs text-muted">{dday.title}</p>
          <p className="font-bold">{formatDday(ddayStatus(dday, today).days)}</p>
        </div>
      ))}
    </div>
  )
}
