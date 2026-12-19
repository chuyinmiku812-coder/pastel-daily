import { describe, expect, it } from 'vitest'
import { addDays, formatKoreanDate, isDateKey, toDateKey } from '../src/shared/date'

describe('날짜 계산', () => {
  it('현지 시각 기준으로 날짜를 만든다', () => {
    expect(toDateKey(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05')
    expect(toDateKey(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31')
  })

  it.each([
    ['2026-01-31', 1, '2026-02-01'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2027-01-01', -1, '2026-12-31'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2027-02-28', 1, '2027-03-01'],
    ['2028-03-01', -1, '2028-02-29']
  ])('%s에서 %i일 이동하면 %s', (from, days, expected) => {
    expect(addDays(from, days)).toBe(expected)
  })

  it.each(['2027-02-29', '2026-04-31', '2026-13-01', '2026-00-10', '2026-1-1', '', 'today'])(
    '잘못된 날짜 %j를 거부한다',
    (value) => expect(isDateKey(value)).toBe(false)
  )

  it('윤년 2월 29일은 허용한다', () => expect(isDateKey('2028-02-29')).toBe(true))

  it('요일을 포함해 표시한다', () => {
    expect(formatKoreanDate('2026-12-07')).toBe('12월 7일 (월)')
  })
})
