import { useCallback, useEffect, useRef, useState } from 'react'
import type { Result } from '../../shared/api'

/** 저장에 성공할 때마다 알려서, 달력과 할 일처럼 같은 데이터를 보는 화면을 함께 새로 고친다. */
const changes = new EventTarget()

/** 변경 요청을 보낸다. 성공하면 null, 실패하면 사용자에게 보여줄 문구를 돌려준다. */
export async function save(request: Promise<Result<unknown>>): Promise<string | null> {
  const result = await request
  if (!result.ok) return result.message
  changes.dispatchEvent(new Event('change'))
  return null
}

/** 데이터를 읽고, 변경이 생기면 다시 읽는다. load는 useCallback으로 고정해서 넘긴다. */
export function useData<T>(load: () => Promise<Result<T[]>>) {
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const latestRequest = useRef(0)

  const reload = useCallback(async () => {
    const request = ++latestRequest.current
    const result = await load()
    // 날짜를 빠르게 넘길 때 늦게 도착한 이전 응답은 버린다.
    if (request !== latestRequest.current) return
    setLoading(false)
    setError(result.ok ? null : result.message)
    if (result.ok) setData(result.data)
  }, [load])

  useEffect(() => {
    setData([])
    setLoading(true)
    void reload()
    const onChange = (): void => void reload()
    changes.addEventListener('change', onChange)
    return () => changes.removeEventListener('change', onChange)
  }, [reload])

  return { data, loading, error }
}
