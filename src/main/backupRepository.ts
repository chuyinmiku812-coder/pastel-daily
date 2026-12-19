import type { DatabaseSync } from 'node:sqlite'
import type { BackupData } from '../shared/backup'
import { transaction } from './database'

const toBoolean = <T extends object, K extends keyof T>(row: T, ...keys: K[]): T =>
  ({ ...row, ...Object.fromEntries(keys.map((key) => [key, row[key] === 1])) }) as T

/** 사용자 데이터 전체를 한 번에 읽고 바꾼다. 창 위치 같은 앱 설정은 포함하지 않는다. */
export class BackupRepository {
  constructor(private readonly db: DatabaseSync) {}

  read(): BackupData {
    const all = <T>(sql: string): T[] => this.db.prepare(sql).all() as T[]
    return {
      tasks: all<BackupData['tasks'][number]>(
        `SELECT id, title, date, category, priority, completed, repeat_rule AS repeatRule,
                repeat_until AS repeatUntil, created_at AS createdAt, updated_at AS updatedAt
         FROM tasks ORDER BY rowid`
      ).map((row) => toBoolean(row, 'completed')),
      occurrences: all<BackupData['occurrences'][number]>(
        `SELECT task_id AS taskId, date, completed, skipped
         FROM task_occurrences ORDER BY task_id, date`
      ).map((row) => toBoolean(row, 'completed', 'skipped')),
      memos: all<BackupData['memos'][number]>(
        `SELECT id, title, content, created_at AS createdAt, updated_at AS updatedAt
         FROM memos ORDER BY rowid`
      ).map((row) => ({ ...row })),
      ddays: all<BackupData['ddays'][number]>(
        `SELECT id, title, target_date AS targetDate, type, created_at AS createdAt
         FROM ddays ORDER BY rowid`
      ).map((row) => ({ ...row }))
    }
  }

  /** 모두 바꾸거나, 중간에 실패하면 하나도 바꾸지 않는다. */
  replace(data: BackupData): void {
    transaction(this.db, () => {
      this.db.exec('DELETE FROM task_occurrences; DELETE FROM tasks')
      this.db.exec('DELETE FROM memos; DELETE FROM ddays')

      const task = this.db.prepare(
        `INSERT INTO tasks (id, title, date, category, priority, completed, repeat_rule,
                            repeat_until, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      for (const t of data.tasks) {
        task.run(
          t.id,
          t.title,
          t.date,
          t.category,
          t.priority,
          Number(t.completed),
          t.repeatRule,
          t.repeatUntil,
          t.createdAt,
          t.updatedAt
        )
      }
      const occurrence = this.db.prepare('INSERT INTO task_occurrences VALUES (?, ?, ?, ?)')
      for (const o of data.occurrences) {
        occurrence.run(o.taskId, o.date, Number(o.completed), Number(o.skipped))
      }
      const memo = this.db.prepare('INSERT INTO memos VALUES (?, ?, ?, ?, ?)')
      for (const m of data.memos) memo.run(m.id, m.title, m.content, m.createdAt, m.updatedAt)
      const dday = this.db.prepare('INSERT INTO ddays VALUES (?, ?, ?, ?, ?)')
      for (const d of data.ddays) dday.run(d.id, d.title, d.targetDate, d.type, d.createdAt)
    })
  }
}
