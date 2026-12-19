import { BrowserWindow, ipcMain, type IpcMainInvokeEvent } from 'electron'
import { z } from 'zod'
import { CHANNELS, type Result } from '../shared/api'
import { ddaySchema } from '../shared/dday'
import { memoSchema } from '../shared/memo'
import { settingsPatchSchema } from '../shared/settings'
import {
  createTaskSchema,
  dateSchema,
  idSchema,
  rangeSchema,
  removeScopeSchema,
  updateTaskSchema
} from '../shared/task'
import type { BackupService } from './backupService'
import type { DdayRepository } from './ddayRepository'
import type { DesktopSettings } from './desktopSettings'
import { UserError } from './errors'
import type { MemoRepository } from './memoRepository'
import type { TaskRepository } from './taskRepository'
import { resetWindowBounds } from './window'

function toMessage(error: unknown): string {
  if (error instanceof z.ZodError) {
    const message = error.issues[0]?.message ?? ''
    // 직접 쓴 안내 문구만 보여주고, Zod의 영어 기본 문구는 감춘다.
    return /[가-힣]/.test(message) ? message : '입력값을 확인해 주세요.'
  }
  if (error instanceof UserError) return error.message
  console.error(error)
  return '저장하지 못했어요. 잠시 후 다시 시도해 주세요.'
}

interface IpcDependencies {
  tasks: TaskRepository
  memos: MemoRepository
  ddays: DdayRepository
  backup: BackupService
  settings: DesktopSettings
  isTrustedUrl: (url: string) => boolean
}

export function registerIpc(deps: IpcDependencies): void {
  const { tasks, memos, ddays, backup, settings, isTrustedUrl } = deps

  /** 모든 채널이 거치는 공통 경로: 보낸 화면을 확인하고, 실패를 안전한 문구로 바꾼다. */
  const handle = (
    channel: string,
    run: (event: IpcMainInvokeEvent, ...args: unknown[]) => unknown
  ): void => {
    ipcMain.handle(channel, async (event, ...args: unknown[]): Promise<Result<unknown>> => {
      if (!event.senderFrame || !isTrustedUrl(event.senderFrame.url)) {
        return { ok: false, message: '허용되지 않은 요청이에요.' }
      }
      try {
        return { ok: true, data: (await run(event, ...args)) ?? null }
      } catch (error) {
        return { ok: false, message: toMessage(error) }
      }
    })
  }

  const windowOf = (event: IpcMainInvokeEvent): BrowserWindow => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (!window) throw new Error('요청을 보낸 창을 찾을 수 없습니다.')
    return window
  }

  handle(CHANNELS.tasksList, (_event, range) => tasks.list(rangeSchema.parse(range)))
  handle(CHANNELS.tasksCreate, (_event, input) => tasks.create(createTaskSchema.parse(input)))
  handle(CHANNELS.tasksUpdate, (_event, id, patch) =>
    tasks.update(idSchema.parse(id), updateTaskSchema.parse(patch))
  )
  handle(CHANNELS.tasksSetCompleted, (_event, id, date, completed) =>
    tasks.setCompleted(idSchema.parse(id), dateSchema.parse(date), z.boolean().parse(completed))
  )
  handle(CHANNELS.tasksRemove, (_event, id, date, scope) =>
    tasks.remove(idSchema.parse(id), dateSchema.parse(date), removeScopeSchema.parse(scope))
  )

  handle(CHANNELS.memosList, () => memos.list())
  handle(CHANNELS.memosCreate, (_event, input) => memos.create(memoSchema.parse(input)))
  handle(CHANNELS.memosUpdate, (_event, id, input) =>
    memos.update(idSchema.parse(id), memoSchema.parse(input))
  )
  handle(CHANNELS.memosRemove, (_event, id) => memos.remove(idSchema.parse(id)))

  handle(CHANNELS.ddaysList, () => ddays.list())
  handle(CHANNELS.ddaysCreate, (_event, input) => ddays.create(ddaySchema.parse(input)))
  handle(CHANNELS.ddaysUpdate, (_event, id, input) =>
    ddays.update(idSchema.parse(id), ddaySchema.parse(input))
  )
  handle(CHANNELS.ddaysRemove, (_event, id) => ddays.remove(idSchema.parse(id)))

  handle(CHANNELS.dataExport, (event) => backup.export(windowOf(event)))
  handle(CHANNELS.dataRestore, (event) => backup.restore(windowOf(event)))
  handle(CHANNELS.dataReset, (event) => backup.reset(windowOf(event)))

  handle(CHANNELS.windowMinimize, (event) => windowOf(event).minimize())
  handle(CHANNELS.windowClose, (event) => {
    const window = windowOf(event)
    // 응답을 돌려준 다음 창을 닫는다.
    setImmediate(() => window.close())
  })
  handle(CHANNELS.windowResetBounds, (event) => resetWindowBounds(windowOf(event)))

  handle(CHANNELS.settingsGet, () => settings.get())
  handle(CHANNELS.settingsUpdate, (_event, patch) =>
    settings.update(settingsPatchSchema.parse(patch))
  )
}
