export type Operator = '+' | '-' | '×' | '÷'

export type CalculatorKey =
  | { type: 'digit'; digit: string }
  | { type: 'operator'; operator: Operator }
  | { type: 'dot' | 'negate' | 'backspace' | 'clear' | 'equals' }

export interface CalculatorState {
  /** 확정된 '숫자, 연산자' 쌍. */
  terms: Array<{ value: string; operator: Operator }>
  /** 지금 입력 중인 숫자. 연산자를 막 눌렀다면 빈 문자열이다. */
  entry: string
  /** = 를 누른 뒤의 결과. */
  result: { expression: string; value: string | null; message?: string } | null
}

export const INITIAL_CALCULATOR: CalculatorState = { terms: [], entry: '0', result: null }

const MAX_DIGITS = 15

/** 곱셈과 나눗셈을 먼저 계산한다. */
function evaluate(terms: CalculatorState['terms'], last: string): number {
  const sums: number[] = []
  let current = Number(terms[0]?.value ?? last)
  terms.forEach(({ operator }, index) => {
    const next = Number(terms[index + 1]?.value ?? last)
    if (operator === '×') current *= next
    else if (operator === '÷') current /= next
    else {
      sums.push(current)
      current = operator === '+' ? next : -next
    }
  })
  return sums.reduce((total, value) => total + value, 0) + current
}

/** 0.1 + 0.2가 0.30000000000000004로 보이지 않게 유효숫자 12자리로 정리한다. */
const tidy = (value: number): string => String(Number(value.toPrecision(12)))

export function formatNumber(value: string): string {
  if (value.includes('e')) return value
  const [integer, fraction] = value.split('.')
  const grouped = integer.replace(/\B(?=(\d{3})+$)/g, ',')
  return fraction === undefined ? grouped : `${grouped}.${fraction}`
}

export function formatExpression({ terms, entry }: CalculatorState, withEntry: boolean): string {
  const parts = terms.map(({ value, operator }) => `${formatNumber(value)} ${operator}`)
  if (withEntry) parts.push(formatNumber(entry))
  return parts.join(' ')
}

export function calculate(state: CalculatorState, key: CalculatorKey): CalculatorState {
  if (key.type === 'clear') return INITIAL_CALCULATOR

  if (state.result) {
    const { value } = state.result
    // 결과에서 이어서 계산하거나, 숫자를 누르면 새로 시작한다.
    const continues = key.type === 'operator' || key.type === 'negate'
    if (key.type === 'equals') return state
    if (key.type === 'backspace' || (continues && value === null)) return INITIAL_CALCULATOR
    return calculate({ terms: [], entry: continues && value ? value : '0', result: null }, key)
  }

  const { terms, entry } = state
  switch (key.type) {
    case 'digit': {
      if (entry.replace(/\D/g, '').length >= MAX_DIGITS) return state
      const negative = entry.startsWith('-')
      const digits = negative ? entry.slice(1) : entry
      const next = digits === '0' ? key.digit : digits + key.digit
      return { ...state, entry: negative ? `-${next}` : next }
    }
    case 'dot':
      return entry.includes('.') ? state : { ...state, entry: `${entry || '0'}.` }
    case 'negate':
      if (entry === '') return state
      return { ...state, entry: entry.startsWith('-') ? entry.slice(1) : `-${entry}` }
    case 'backspace': {
      if (entry === '') return state
      const rest = entry.slice(0, -1)
      return { ...state, entry: rest === '' || rest === '-' ? '0' : rest }
    }
    case 'operator': {
      const { operator } = key
      // 연산자를 연달아 누르면 마지막에 누른 것으로 바꾼다.
      if (entry === '') {
        const last = terms[terms.length - 1]
        return { ...state, terms: [...terms.slice(0, -1), { ...last, operator }] }
      }
      return { terms: [...terms, { value: tidy(Number(entry)), operator }], entry: '', result: null }
    }
    case 'equals': {
      if (terms.length === 0 || entry === '') return state
      const last = tidy(Number(entry))
      const value = evaluate(terms, last)
      const expression = `${formatExpression({ ...state, entry: last }, true)} =`
      if (Number.isFinite(value)) {
        return { ...state, result: { expression, value: tidy(value) } }
      }
      const dividedByZero = terms.some(
        ({ operator }, index) =>
          operator === '÷' && Number(terms[index + 1]?.value ?? last) === 0
      )
      const message = dividedByZero ? '0으로 나눌 수 없어요' : '너무 큰 수예요'
      return { ...state, result: { expression, value: null, message } }
    }
  }
}
