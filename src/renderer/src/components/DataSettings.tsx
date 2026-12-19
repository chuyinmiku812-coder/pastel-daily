import { useState } from 'react'
import { save } from '../store'
import { Notice, outlineButton } from './ui'
import { Row } from './SettingsRow'

/** 각 작업을 실행하고 보여줄 문구를 돌려준다. 사용자가 취소했으면 null이다. */
const ACTIONS = {
  export: async (): Promise<string | null> => {
    const result = await window.api.data.export()
    if (!result.ok) return result.message
    return result.data && `${result.data} 파일로 저장했어요.`
  },
  restore: async (): Promise<string | null> => {
    const request = window.api.data.restore()
    const error = await save(request)
    const result = await request
    if (!result.ok || !result.data) return error
    const { tasks, memos, ddays } = result.data
    return `복원했어요. 할 일 ${tasks}개, 메모 ${memos}개, D-day ${ddays}개`
  },
  reset: async (): Promise<string | null> => {
    const request = window.api.data.reset()
    const error = await save(request)
    const result = await request
    return result.ok && result.data ? '모든 데이터를 지웠어요.' : error
  }
}

export function DataSettings() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const run = async (action: keyof typeof ACTIONS): Promise<void> => {
    setBusy(true)
    setMessage(null)
    setMessage(await ACTIONS[action]())
    setBusy(false)
  }

  const button = (label: string, action: keyof typeof ACTIONS) => (
    <button
      type="button"
      disabled={busy}
      onClick={() => void run(action)}
      className={`${outlineButton} px-3 py-2 text-sm disabled:opacity-50`}
    >
      {label}
    </button>
  )

  return (
    <section className="mt-5">
      <h2 className="text-lg font-bold">데이터</h2>
      <div className="divide-y divide-soft">
        <Row title="백업" description="할 일, 메모, D-day를 파일 하나로 저장해요.">
          {button('내보내기', 'export')}
        </Row>
        <Row title="복원" description="지금 데이터를 백업 파일의 내용으로 바꿔요.">
          {button('파일 고르기', 'restore')}
        </Row>
        <Row title="초기화" description="할 일, 메모, D-day를 모두 지워요.">
          {button('모두 지우기', 'reset')}
        </Row>
      </div>
      <Notice message={message} onClose={() => setMessage(null)} />
    </section>
  )
}
