/** 날짜는 시간대 영향을 받지 않도록 'YYYY-MM-DD' 문자열(DateKey)로만 주고받는다. */
export type DateKey = string

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

const pad = (value: number, length: number): string => String(value).padStart(length, '0')

/** 사용자의 현지 시각 기준 날짜. toISOString()은 UTC라서 한국에서는 오전 9시 전에 하루가 밀린다. */
export function toDateKey(date: Date): DateKey {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`
}

function parseUtc(key: DateKey): Date {
  return new Date(`${key}T00:00:00.000Z`)
}

export function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = parseUtc(value)
  // 2월 30일처럼 존재하지 않는 날짜가 3월로 넘어가는 경우를 걸러낸다.
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function addDays(key: DateKey, days: number): DateKey {
  const date = parseUtc(key)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function formatKoreanDate(key: DateKey): string {
  const date = parseUtc(key)
  return `${date.getUTCMonth() + 1}월 ${date.getUTCDate()}일 (${WEEKDAYS[date.getUTCDay()]})`
}

export const isWeekend = (key: DateKey): boolean => [0, 6].includes(parseUtc(key).getUTCDay())

export function diffDays(from: DateKey, to: DateKey): number {
  return (parseUtc(to).getTime() - parseUtc(from).getTime()) / 86_400_000
}

/** 2월 30일처럼 없는 날은 그 달의 마지막 날로 맞춘다. month는 1~12를 벗어나도 된다. */
export function clampedDate(year: number, month: number, day: number): DateKey {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return new Date(Date.UTC(year, month - 1, Math.min(day, lastDay))).toISOString().slice(0, 10)
}

export function dateParts(key: DateKey): { year: number; month: number; day: number } {
  const [year, month, day] = key.split('-').map(Number)
  return { year, month, day }
}

/** 같은 날짜를 유지하며 달을 옮긴다. 1월 31일의 다음 달은 2월 28일(윤년 29일)이다. */
export function addMonths(key: DateKey, months: number): DateKey {
  const { year, month, day } = dateParts(key)
  return clampedDate(year, month + months, day)
}

/** 그 달을 포함하는 6주(42일). 달마다 높이가 바뀌지 않도록 항상 6주를 채운다. */
export function monthGrid(key: DateKey): DateKey[] {
  const first = `${key.slice(0, 7)}-01`
  const start = addDays(first, -parseUtc(first).getUTCDay())
  return Array.from({ length: 42 }, (_, index) => addDays(start, index))
}
