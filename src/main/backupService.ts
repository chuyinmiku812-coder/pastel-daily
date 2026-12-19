import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { app, type BrowserWindow, dialog } from 'electron'
import { type BackupCounts, countBackup, parseBackup, serializeBackup } from '../shared/backup'
import { toDateKey } from '../shared/date'
import type { BackupRepository } from './backupRepository'
import { UserError } from './errors'

const FILTERS = [{ name: 'Pastel Daily 백업', extensions: ['json'] }]
const MAX_FILE_BYTES = 50 * 1024 * 1024

/** 쓰는 도중 실패해도 기존 파일이 반쪽이 되지 않게, 다 쓴 다음 이름을 바꾼다. */
async function writeSafely(path: string, text: string): Promise<void> {
  const temporary = `${path}.tmp`
  try {
    await writeFile(temporary, text, 'utf8')
    await rename(temporary, path)
  } catch (error) {
    console.error(error)
    await rm(temporary, { force: true })
    throw new UserError('파일을 저장하지 못했어요. 다른 위치를 골라 주세요.')
  }
}

/** 파일 선택창과 확인창을 포함한 백업 기능. 사용자가 취소하면 null을 돌려준다. */
export class BackupService {
  constructor(private readonly repository: BackupRepository) {}

  /** 저장한 파일 이름을 돌려준다. */
  async export(window: BrowserWindow): Promise<string | null> {
    const { filePath } = await dialog.showSaveDialog(window, {
      title: '백업 내보내기',
      defaultPath: join(app.getPath('documents'), `pastel-daily-${toDateKey(new Date())}.json`),
      filters: FILTERS
    })
    if (!filePath) return null
    await writeSafely(filePath, serializeBackup(this.repository.read(), new Date()))
    return basename(filePath)
  }

  async restore(window: BrowserWindow): Promise<BackupCounts | null> {
    const { filePaths } = await dialog.showOpenDialog(window, {
      title: '백업에서 복원',
      defaultPath: app.getPath('documents'),
      filters: FILTERS,
      properties: ['openFile']
    })
    const [path] = filePaths
    if (!path) return null

    const backup = parseBackup(await this.readBackupFile(path))
    if (!backup.ok) throw new UserError(backup.message)

    const counts = countBackup(backup.data)
    const confirmed = await this.confirm(window, {
      message: '지금 데이터를 백업 내용으로 바꿀까요?',
      detail: `할 일 ${counts.tasks}개, 메모 ${counts.memos}개, D-day ${counts.ddays}개로 바뀌어요.`,
      action: '복원'
    })
    if (!confirmed) return null
    await this.keepCurrentData('before-restore')
    this.repository.replace(backup.data)
    return counts
  }

  /** 초기화했으면 true. */
  async reset(window: BrowserWindow): Promise<true | null> {
    const counts = countBackup(this.repository.read())
    const confirmed = await this.confirm(window, {
      message: '모든 데이터를 지울까요?',
      detail: `할 일 ${counts.tasks}개, 메모 ${counts.memos}개, D-day ${counts.ddays}개가 지워져요. 테마와 창 설정은 그대로예요.`,
      action: '모두 지우기'
    })
    if (!confirmed) return null
    await this.keepCurrentData('before-reset')
    this.repository.replace({ tasks: [], occurrences: [], memos: [], ddays: [] })
    return true
  }

  private async confirm(
    window: BrowserWindow,
    { message, detail, action }: { message: string; detail: string; action: string }
  ): Promise<boolean> {
    const { response } = await dialog.showMessageBox(window, {
      type: 'warning',
      title: 'Pastel Daily',
      message,
      detail: `${detail}\n\n바꾸기 전 데이터는 앱 폴더의 backups에 자동으로 보관해요.`,
      buttons: [action, '취소'],
      defaultId: 1,
      cancelId: 1,
      noLink: true
    })
    return response === 0
  }

  /** 실수로 바꿨을 때 되돌릴 수 있게 한다. 보관에 실패하면 데이터도 바꾸지 않는다. */
  private async keepCurrentData(reason: string): Promise<void> {
    const directory = join(app.getPath('userData'), 'backups')
    await mkdir(directory, { recursive: true })
    const now = new Date()
    const name = `${reason}-${now.toISOString().replace(/[:.]/g, '-')}.json`
    await writeSafely(join(directory, name), serializeBackup(this.repository.read(), now))
  }

  private async readBackupFile(path: string): Promise<string> {
    try {
      if ((await stat(path)).size <= MAX_FILE_BYTES) return await readFile(path, 'utf8')
    } catch (error) {
      console.error(error)
      throw new UserError('파일을 열지 못했어요.')
    }
    throw new UserError('파일이 너무 커요. 백업 파일이 맞는지 확인해 주세요.')
  }
}
