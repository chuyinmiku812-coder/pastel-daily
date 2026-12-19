import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { CHANNELS, type PastelApi } from '../shared/api'
import type { AppSettings } from '../shared/settings'

const invoke = ipcRenderer.invoke.bind(ipcRenderer)

// ipcRenderer 자체는 노출하지 않고, 정해진 채널을 부르는 함수만 화면에 건넨다.
const api: PastelApi = {
  tasks: {
    list: (range) => invoke(CHANNELS.tasksList, range),
    create: (input) => invoke(CHANNELS.tasksCreate, input),
    update: (id, patch) => invoke(CHANNELS.tasksUpdate, id, patch),
    setCompleted: (id, date, completed) =>
      invoke(CHANNELS.tasksSetCompleted, id, date, completed),
    remove: (id, date, scope) => invoke(CHANNELS.tasksRemove, id, date, scope)
  },
  memos: {
    list: () => invoke(CHANNELS.memosList),
    create: (input) => invoke(CHANNELS.memosCreate, input),
    update: (id, input) => invoke(CHANNELS.memosUpdate, id, input),
    remove: (id) => invoke(CHANNELS.memosRemove, id)
  },
  ddays: {
    list: () => invoke(CHANNELS.ddaysList),
    create: (input) => invoke(CHANNELS.ddaysCreate, input),
    update: (id, input) => invoke(CHANNELS.ddaysUpdate, id, input),
    remove: (id) => invoke(CHANNELS.ddaysRemove, id)
  },
  data: {
    export: () => invoke(CHANNELS.dataExport),
    restore: () => invoke(CHANNELS.dataRestore),
    reset: () => invoke(CHANNELS.dataReset)
  },
  window: {
    minimize: () => invoke(CHANNELS.windowMinimize),
    close: () => invoke(CHANNELS.windowClose),
    resetBounds: () => invoke(CHANNELS.windowResetBounds)
  },
  settings: {
    get: () => invoke(CHANNELS.settingsGet),
    update: (patch) => invoke(CHANNELS.settingsUpdate, patch),
    onChange: (listener) => {
      // Electron의 event 객체는 화면에 넘기지 않는다.
      const forward = (_event: IpcRendererEvent, settings: AppSettings): void => listener(settings)
      ipcRenderer.on(CHANNELS.settingsChanged, forward)
      return () => {
        ipcRenderer.off(CHANNELS.settingsChanged, forward)
      }
    }
  }
}

contextBridge.exposeInMainWorld('api', api)
