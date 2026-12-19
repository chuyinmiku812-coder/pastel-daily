import { type RefObject, useEffect } from 'react'

interface Options {
  /** 다른 탭을 보는 동안에는 동작하지 않게 한다. */
  active: boolean
  input: RefObject<HTMLInputElement | null>
  onMove: (days: number) => void
  onToday: () => void
}

/** 할 일과 달력에서 함께 쓰는 단축키: Ctrl+N, Alt+←/→, Alt+Home */
export function useDayShortcuts({ active, input, onMove, onToday }: Options): void {
  useEffect(() => {
    if (!active) return
    const onKeyDown = (event: KeyboardEvent): void => {
      const { altKey, ctrlKey, shiftKey, key, code } = event
      if (ctrlKey && !altKey && !shiftKey && code === 'KeyN') input.current?.focus()
      else if (altKey && !ctrlKey && key === 'ArrowLeft') onMove(-1)
      else if (altKey && !ctrlKey && key === 'ArrowRight') onMove(1)
      else if (altKey && !ctrlKey && key === 'Home') onToday()
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })
}
