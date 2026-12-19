import { Minus, Pin, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Mascot } from './Mascot'

const CHEERS = [
  '작은 한 걸음도 충분히 멋져요!',
  '오늘도 나만의 속도로 가요.',
  '하나씩 하다 보면 다 돼요!',
  '잠깐 쉬어가도 괜찮아요.',
  '시작한 것만으로도 대단해요!',
  '어제보다 조금 더 가볍게.',
  '오늘의 나를 응원해요!'
]

function WindowButton(props: {
  label: string
  pressed?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={props.label}
      title={props.label}
      aria-pressed={props.pressed}
      onClick={props.onClick}
      className={`grid size-9 place-items-center rounded-xl transition-colors ${
        props.pressed ? 'bg-primary text-white' : 'bg-white/80 text-muted hover:bg-soft'
      }`}
    >
      {props.children}
    </button>
  )
}

interface Props {
  today: string
  pinned: boolean
  onTogglePin: () => void
}

export function Header({ today, pinned, onTogglePin }: Props) {
  return (
    <header className="drag flex items-center gap-3">
      <Mascot />
      <div className="min-w-0 flex-1">
        <h1 className="text-xs font-semibold text-primary-deep">Pastel Daily</h1>
        <p className="font-bold break-keep">{CHEERS[Number(today.slice(-2)) % CHEERS.length]}</p>
      </div>
      <div className="no-drag flex gap-1.5 self-start">
        <WindowButton label="항상 위" pressed={pinned} onClick={onTogglePin}>
          <Pin size={16} />
        </WindowButton>
        <WindowButton label="최소화" onClick={() => void window.api.window.minimize()}>
          <Minus size={16} />
        </WindowButton>
        <WindowButton label="트레이로 숨기기" onClick={() => void window.api.window.close()}>
          <X size={16} />
        </WindowButton>
      </div>
    </header>
  )
}
