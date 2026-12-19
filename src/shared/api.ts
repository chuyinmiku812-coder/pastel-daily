import type { BackupCounts } from './backup'
import type { Dday, DdayInput } from './dday'
import type { Memo, MemoInput } from './memo'
import type { AppSettings, SettingsPatch } from './settings'
import type { CreateTaskInput, DateRange, RemoveScope, Task, UpdateTaskInput } from './task'

/** main과 preload가 함께 쓰는 IPC 채널 목록. 여기에 없는 기능은 화면에서 호출할 수 없다. */
export const CHANNELS = {
  tasksList: 'tasks:list',
  tasksCreate: 'tasks:create',
  tasksUpdate: 'tasks:update',
  tasksSetCompleted: 'tasks:set-completed',
  tasksRemove: 'tasks:remove',
  memosList: 'memos:list',
  memosCreate: 'memos:create',
  memosUpdate: 'memos:update',
  memosRemove: 'memos:remove',
  ddaysList: 'ddays:list',
  ddaysCreate: 'ddays:create',
  ddaysUpdate: 'ddays:update',
  ddaysRemove: 'ddays:remove',
  dataExport: 'data:export',
  dataRestore: 'data:restore',
  dataReset: 'data:reset',
  windowMinimize: 'window:minimize',
  windowClose: 'window:close',
  windowResetBounds: 'window:reset-bounds',
  settingsGet: 'settings:get',
  settingsUpdate: 'settings:update',
  /** main → renderer 알림. 트레이에서 바꾼 설정을 화면에 반영한다. */
  settingsChanged: 'settings:changed'
} as const

/** 예외를 그대로 넘기면 내부 정보가 섞이므로 성공/실패를 값으로 돌려준다. */
export type Result<T> = { ok: true; data: T } | { ok: false; message: string }

type Reply<T> = Promise<Result<T>>

export interface PastelApi {
  tasks: {
    list(range: DateRange): Reply<Task[]>
    create(input: CreateTaskInput): Reply<Task>
    /** 반복 일정은 모든 날짜에 적용된다. */
    update(id: string, patch: UpdateTaskInput): Reply<null>
    setCompleted(id: string, date: string, completed: boolean): Reply<null>
    remove(id: string, date: string, scope: RemoveScope): Reply<null>
  }
  memos: {
    list(): Reply<Memo[]>
    create(input: MemoInput): Reply<Memo>
    update(id: string, input: MemoInput): Reply<null>
    remove(id: string): Reply<null>
  }
  ddays: {
    list(): Reply<Dday[]>
    create(input: DdayInput): Reply<Dday>
    update(id: string, input: DdayInput): Reply<null>
    remove(id: string): Reply<null>
  }
  /** 파일 선택과 확인은 main이 맡는다. 사용자가 취소하면 data가 null이다. */
  data: {
    /** 저장한 파일 이름 */
    export(): Reply<string | null>
    restore(): Reply<BackupCounts | null>
    reset(): Reply<true | null>
  }
  window: {
    minimize(): Reply<null>
    close(): Reply<null>
    resetBounds(): Reply<null>
  }
  settings: {
    get(): Reply<AppSettings>
    update(patch: SettingsPatch): Reply<AppSettings>
    /** 구독을 해제하는 함수를 돌려준다. */
    onChange(listener: (settings: AppSettings) => void): () => void
  }
}
