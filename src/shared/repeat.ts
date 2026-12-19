import { clampedDate, type DateKey, dateParts, diffDays, isWeekend } from './date'

export const REPEAT_RULES = ['daily', 'weekdays', 'weekly', 'monthly', 'yearly'] as const
export type RepeatRule = (typeof REPEAT_RULES)[number]

export const REPEAT_LABELS: Record<RepeatRule, string> = {
  daily: '매일',
  weekdays: '평일',
  weekly: '매주',
  monthly: '매월',
  yearly: '매년'
}

/**
 * start에 시작한 반복 일정이 date에도 있는지 판단한다.
 * 31일에 시작한 매월 일정은 짧은 달의 마지막 날에, 2월 29일의 매년 일정은 평년 2월 28일에 온다.
 */
export function occursOn(rule: RepeatRule, start: DateKey, date: DateKey): boolean {
  if (date < start) return false
  const from = dateParts(start)
  const on = dateParts(date)
  switch (rule) {
    case 'daily':
      return true
    case 'weekdays':
      return !isWeekend(date)
    case 'weekly':
      return diffDays(start, date) % 7 === 0
    case 'monthly':
      return date === clampedDate(on.year, on.month, from.day)
    case 'yearly':
      return date === clampedDate(on.year, from.month, from.day)
  }
}
