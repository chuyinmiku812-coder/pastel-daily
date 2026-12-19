import { describe, expect, it } from 'vitest'
import {
  calculate,
  type CalculatorKey,
  formatNumber,
  INITIAL_CALCULATOR
} from '../src/shared/calculator'

const KEYS: Record<string, CalculatorKey> = {
  '+': { type: 'operator', operator: '+' },
  '-': { type: 'operator', operator: '-' },
  '*': { type: 'operator', operator: '×' },
  '/': { type: 'operator', operator: '÷' },
  '.': { type: 'dot' },
  '=': { type: 'equals' },
  n: { type: 'negate' },
  '<': { type: 'backspace' },
  c: { type: 'clear' }
}
const press = (keys: string) =>
  [...keys].reduce(
    (state, key) => calculate(state, KEYS[key] ?? { type: 'digit', digit: key }),
    INITIAL_CALCULATOR
  )

describe('계산기', () => {
  it.each([
    ['1+2=', '3'],
    ['2+3*4=', '14'],
    ['20-6/2-1=', '16'],
    ['2*3+4*5=', '26'],
    ['8/4/2=', '1'],
    ['.1+.2=', '0.3'],
    ['1/3*3=', '1'],
    ['5n*3=', '-15'],
    ['5-8=', '-3'],
    ['5+*3=', '15'],
    ['12<+3=', '4'],
    ['007+1=', '8'],
    ['1.5.5+1=', '2.55'],
    ['2+3=*4=', '20'],
    ['2+3=7+1=', '8'],
    ['2+3=n=', '5'],
    ['9c1+1=', '2']
  ])('%s → %s', (keys, expected) => {
    const state = press(keys)
    expect(state.result?.value ?? state.entry.replace('-', '')).toBe(expected)
  })

  it('0으로 나누면 안내하고, 다음 입력은 새로 시작한다', () => {
    expect(press('5/0=').result).toMatchObject({ value: null, message: '0으로 나눌 수 없어요' })
    expect(press('5/0=+').terms).toEqual([])
    expect(press('5/0=3+4=').result?.value).toBe('7')
  })

  it('식이 끝나지 않았으면 =를 무시한다', () => {
    expect(press('5+=').result).toBeNull()
    expect(press('5=').result).toBeNull()
  })

  it('15자리까지만 입력한다', () => {
    expect(press('12345678901234567').entry).toBe('123456789012345')
  })

  it.each([
    ['1234567.8901', '1,234,567.8901'],
    ['-1000', '-1,000'],
    ['999', '999'],
    ['5.', '5.'],
    ['1e+21', '1e+21']
  ])('%s을 %s로 보여준다', (value, expected) => {
    expect(formatNumber(value)).toBe(expected)
  })
})
