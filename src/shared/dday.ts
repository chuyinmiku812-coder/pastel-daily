import { z } from 'zod'
import { clampedDate, type DateKey, dateParts, diffDays } from './date'
import { dateSchema } from './task'

export const DDAY_TITLE_MAX = 50

export const ddaySchema = z.strictObject({
  title: z
    .string()
    .trim()
    .min(1, '이름을 입력해 주세요.')
    .max(DDAY_TITLE_MAX, `이름은 ${DDAY_TITLE_MAX}자까지 쓸 수 있어요.`),
  targetDate: dateSchema,
  type: z.enum(['anniversary', 'deadline'])
})

export type DdayInput = z.infer<typeof ddaySchema>

export interface Dday extends DdayInput {
  id: string
  createdAt: string
}

export interface DdayStatus {
  /** 다음으로 돌아오는 날짜. 지난 마감일은 원래 날짜 그대로다. */
  date: DateKey
  /** 남은 날 수. 지났으면 음수. */
  days: number
  /** 기념일이 몇 주년인지. 첫 해이거나 마감일이면 0. */
  years: number
}

/** 마감일은 지나면 D+로 세고, 기념일은 매년 다음 날짜로 넘어간다. */
export function ddayStatus(dday: Pick<Dday, 'targetDate' | 'type'>, today: DateKey): DdayStatus {
  const { targetDate, type } = dday
  if (type === 'deadline' || targetDate >= today) {
    return { date: targetDate, days: diffDays(today, targetDate), years: 0 }
  }
  const target = dateParts(targetDate)
  let { year } = dateParts(today)
  if (clampedDate(year, target.month, target.day) < today) year += 1
  const date = clampedDate(year, target.month, target.day)
  return { date, days: diffDays(today, date), years: year - target.year }
}

export function formatDday(days: number): string {
  if (days === 0) return 'D-DAY'
  return days > 0 ? `D-${days}` : `D+${-days}`
}

/** 다가오는 날을 가까운 순서로, 지난 날은 그 뒤에 최근 순서로 놓는다. */
export function sortDdays<T extends Pick<Dday, 'targetDate' | 'type'>>(
  ddays: T[],
  today: DateKey
): T[] {
  const rank = (dday: T): number => {
    const { days } = ddayStatus(dday, today)
    return days >= 0 ? days : 1_000_000_000 - days
  }
  return [...ddays].sort((a, b) => rank(a) - rank(b))
}
