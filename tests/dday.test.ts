import { describe, expect, it } from 'vitest'
import { ddayStatus, formatDday, sortDdays } from '../src/shared/dday'

const deadline = (targetDate: string) => ({ targetDate, type: 'deadline' as const })
const anniversary = (targetDate: string) => ({ targetDate, type: 'anniversary' as const })

describe('D-day', () => {
  it.each([
    ['2026-12-25', 'D-18'],
    ['2026-12-07', 'D-DAY'],
    ['2026-12-04', 'D+3'],
    ['2027-01-01', 'D-25']
  ])('12월 7일에 마감일 %s은 %s', (target, expected) => {
    expect(formatDday(ddayStatus(deadline(target), '2026-12-07').days)).toBe(expected)
  })

  it('지난 기념일은 다음 해로 넘어가 몇 주년인지 센다', () => {
    const status = { date: '2027-03-01', days: 84, years: 7 }
    expect(ddayStatus(anniversary('2020-03-01'), '2026-12-07')).toEqual(status)
  })

  it('기념일 당일은 D-DAY다', () => {
    expect(ddayStatus(anniversary('2020-12-07'), '2026-12-07')).toMatchObject({ days: 0, years: 6 })
  })

  it('2월 29일 기념일은 평년에 2월 28일로 센다', () => {
    expect(ddayStatus(anniversary('2024-02-29'), '2027-01-01').date).toBe('2027-02-28')
    expect(ddayStatus(anniversary('2024-02-29'), '2028-01-01').date).toBe('2028-02-29')
  })

  it('가까운 날부터, 지난 날은 마지막에 놓는다', () => {
    const items = ['2026-12-01', '2027-01-01', '2026-12-06', '2026-12-10'].map(deadline)
    expect(sortDdays(items, '2026-12-07').map((d) => d.targetDate)).toEqual([
      '2026-12-10',
      '2027-01-01',
      '2026-12-06',
      '2026-12-01'
    ])
  })
})
