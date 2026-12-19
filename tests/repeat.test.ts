import { describe, expect, it } from 'vitest'
import { addMonths, monthGrid } from '../src/shared/date'
import { occursOn, type RepeatRule } from '../src/shared/repeat'

describe('반복 일정 계산', () => {
  it.each<[RepeatRule, string, string, boolean]>([
    ['daily', '2026-12-19', '2027-03-01', true],
    ['daily', '2026-12-19', '2026-12-18', false],
    ['weekdays', '2026-12-18', '2026-12-21', true],
    ['weekdays', '2026-12-18', '2026-12-19', false],
    ['weekly', '2026-12-19', '2027-01-02', true],
    ['weekly', '2026-12-19', '2026-12-25', false],
    ['monthly', '2026-01-31', '2026-02-28', true],
    ['monthly', '2026-01-31', '2028-02-29', true],
    ['monthly', '2026-01-31', '2028-02-28', false],
    ['monthly', '2026-01-31', '2026-04-30', true],
    ['monthly', '2026-01-31', '2026-03-31', true],
    ['monthly', '2026-01-31', '2026-03-30', false],
    ['monthly', '2026-02-28', '2026-03-31', false],
    ['yearly', '2028-02-29', '2029-02-28', true],
    ['yearly', '2028-02-29', '2032-02-29', true],
    ['yearly', '2028-02-29', '2032-02-28', false],
    ['yearly', '2026-12-25', '2027-11-25', false]
  ])('%s: %s 시작, %s → %s', (rule, start, date, expected) => {
    expect(occursOn(rule, start, date)).toBe(expected)
  })
})

describe('달력', () => {
  it.each([
    ['2027-01-31', 1, '2027-02-28'],
    ['2028-01-31', 1, '2028-02-29'],
    ['2026-12-31', 1, '2027-01-31'],
    ['2027-01-15', -1, '2026-12-15']
  ])('%s에서 %i달 이동하면 %s', (from, months, expected) => {
    expect(addMonths(from, months)).toBe(expected)
  })

  it('일요일부터 6주를 채운다', () => {
    const december = monthGrid('2026-12-19')
    expect(december).toHaveLength(42)
    expect(december[0]).toBe('2026-11-29')
    expect(december[41]).toBe('2027-01-09')
    // 1일이 일요일이면 앞에 빈 주를 만들지 않는다.
    expect(monthGrid('2026-11-10')[0]).toBe('2026-11-01')
  })
})
