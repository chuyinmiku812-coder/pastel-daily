import { Component, type ErrorInfo, type ReactNode } from 'react'

/** 화면을 그리다 오류가 나도 빈 창 대신 안내와 복구 방법을 보여준다. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(error, info.componentStack)
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children
    return (
      <div className="drag grid h-full place-content-center gap-3 p-6 text-center" role="alert">
        <p className="font-bold">화면을 보여주는 중에 문제가 생겼어요.</p>
        <p className="text-sm text-muted">저장된 할 일과 메모는 그대로 있어요.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="no-drag mx-auto rounded-xl bg-button px-4 py-2 text-sm font-bold text-white"
        >
          다시 불러오기
        </button>
      </div>
    )
  }
}
