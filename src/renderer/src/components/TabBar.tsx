import {
  Calculator,
  Calendar,
  FileText,
  type LucideIcon,
  Settings,
  SquareCheck,
  Timer
} from 'lucide-react'

export type TabId = 'tasks' | 'calendar' | 'memo' | 'dday' | 'calculator' | 'settings'

const TABS: Array<{ label: string; icon: LucideIcon; id: TabId }> = [
  { label: '할 일', icon: SquareCheck, id: 'tasks' },
  { label: '달력', icon: Calendar, id: 'calendar' },
  { label: '메모', icon: FileText, id: 'memo' },
  { label: 'D-day', icon: Timer, id: 'dday' },
  { label: '계산기', icon: Calculator, id: 'calculator' },
  { label: '설정', icon: Settings, id: 'settings' }
]

interface Props {
  current: TabId
  onSelect: (id: TabId) => void
}

export function TabBar({ current, onSelect }: Props) {
  return (
    <nav aria-label="메뉴" className="grid grid-cols-6 gap-1 rounded-2xl bg-white/60 p-1">
      {TABS.map(({ label, icon: Icon, id }) => (
        <button
          key={label}
          type="button"
          aria-current={id === current ? 'page' : undefined}
          onClick={() => onSelect(id)}
          className={`flex flex-col items-center gap-1 rounded-xl py-2 text-xs font-semibold transition-colors ${
            id === current
              ? 'bg-white text-primary-deep shadow-sm shadow-primary/15'
              : 'text-muted hover:bg-white/70'
          }`}
        >
          <Icon size={18} />
          {label}
        </button>
      ))}
    </nav>
  )
}
