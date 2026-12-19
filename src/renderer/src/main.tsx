import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { applyTheme } from './useSettings'

async function start(): Promise<void> {
  // 저장된 테마를 먼저 적용해, 켤 때 다른 색이 잠깐 보이지 않게 한다.
  const result = await window.api.settings.get()
  const settings = result.ok ? result.data : null
  if (settings) applyTheme(settings.theme)
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ErrorBoundary>
        <App initialSettings={settings} />
      </ErrorBoundary>
    </StrictMode>
  )
}

void start()
