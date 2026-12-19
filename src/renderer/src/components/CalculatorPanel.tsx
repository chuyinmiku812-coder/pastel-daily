import { Delete } from 'lucide-react'
import { type ReactNode, useEffect, useRef } from 'react'
import {
  type CalculatorKey,
  type CalculatorState,
  formatExpression,
  formatNumber,
  type Operator
} from '../../../shared/calculator'
import { Panel } from './ui'

interface Key {
  label: string
  action: CalculatorKey
  content?: ReactNode
  style?: 'operator' | 'equals' | 'wide'
}

const digit = (value: string): Key => ({ label: value, action: { type: 'digit', digit: value } })
const operator = (label: string, value: Operator): Key => ({
  label,
  action: { type: 'operator', operator: value },
  content: value === '-' ? '−' : value,
  style: 'operator'
})

const KEYS: Key[] = [
  { label: '모두 지우기', action: { type: 'clear' }, content: 'C', style: 'operator' },
  {
    label: '한 글자 지우기',
    action: { type: 'backspace' },
    content: <Delete size={20} />,
    style: 'operator'
  },
  { label: '부호 바꾸기', action: { type: 'negate' }, content: '±', style: 'operator' },
  operator('나누기', '÷'),
  ...['7', '8', '9'].map(digit),
  operator('곱하기', '×'),
  ...['4', '5', '6'].map(digit),
  operator('빼기', '-'),
  ...['1', '2', '3'].map(digit),
  operator('더하기', '+'),
  { ...digit('0'), style: 'wide' },
  { label: '소수점', action: { type: 'dot' }, content: '.' },
  { label: '계산하기', action: { type: 'equals' }, content: '=', style: 'equals' }
]

const STYLES = {
  default: 'bg-page hover:bg-soft',
  wide: 'col-span-2 bg-page hover:bg-soft',
  operator: 'bg-soft text-primary-deep hover:bg-line',
  equals: 'bg-button text-white hover:bg-primary-deep'
}

const KEYBOARD: Record<string, CalculatorKey> = {
  '+': { type: 'operator', operator: '+' },
  '-': { type: 'operator', operator: '-' },
  '*': { type: 'operator', operator: '×' },
  '/': { type: 'operator', operator: '÷' },
  '.': { type: 'dot' },
  '=': { type: 'equals' },
  Enter: { type: 'equals' },
  Backspace: { type: 'backspace' },
  Escape: { type: 'clear' }
}

interface Props {
  state: CalculatorState
  onKey: (key: CalculatorKey) => void
}

export function CalculatorPanel({ state, onKey }: Props) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.ctrlKey || event.altKey || event.metaKey) return
      // Tab으로 버튼을 골라 Enter를 눌렀다면 그 버튼이 눌리게 둔다.
      if (event.key === 'Enter' && event.target instanceof HTMLButtonElement) return
      const action: CalculatorKey | undefined = /^\d$/.test(event.key)
        ? { type: 'digit', digit: event.key }
        : KEYBOARD[event.key]
      if (!action) return
      event.preventDefault()
      onKey(action)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onKey])

  // 탭 버튼에 포커스가 남으면 Enter가 =로 동작하지 않으므로 계산기로 옮긴다.
  const display = useRef<HTMLDivElement>(null)
  useEffect(() => display.current?.focus(), [])

  const { result } = state
  const value = result
    ? result.value === null
      ? (result.message ?? '')
      : formatNumber(result.value)
    : formatNumber(state.entry || state.terms[state.terms.length - 1].value)

  return (
    <Panel>
      <h2 className="sr-only">계산기</h2>
      <div
        ref={display}
        tabIndex={-1}
        className="mb-4 rounded-2xl bg-page px-4 py-3 text-right outline-none select-text"
      >
        <p className="min-h-5 text-sm break-all text-muted">
          {result ? result.expression : formatExpression(state, false)}
        </p>
        <output
          aria-label="계산 값"
          className={`block font-bold break-all ${value.length > 14 || result?.message ? 'text-xl' : 'text-3xl'}`}
        >
          {value}
        </output>
      </div>
      <div className="grid min-h-60 flex-1 grid-cols-4 gap-2">
        {KEYS.map(({ label, action, content, style }) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            // 마우스로 누른 버튼에 포커스가 남으면 다음 Enter가 =가 아니라 그 버튼을 누른다.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onKey(action)}
            className={`grid min-h-10 place-items-center rounded-2xl text-lg font-semibold transition-colors ${STYLES[style ?? 'default']}`}
          >
            {content ?? label}
          </button>
        ))}
      </div>
    </Panel>
  )
}
