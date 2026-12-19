import { useEffect, useState } from 'react'
import { toDateKey } from '../../shared/date'

/** 앱을 켜 둔 채 자정이 지나도 '오늘'이 바뀌도록 주기적으로, 그리고 창을 다시 열 때 확인한다. */
export function useToday(): string {
  const [today, setToday] = useState(() => toDateKey(new Date()))
  useEffect(() => {
    const check = (): void => setToday(toDateKey(new Date()))
    const timer = setInterval(check, 15_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return today
}
