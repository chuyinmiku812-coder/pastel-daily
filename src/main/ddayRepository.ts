import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import type { Dday, DdayInput } from '../shared/dday'
import { NotFoundError } from './errors'

export class DdayRepository {
  constructor(private readonly db: DatabaseSync) {}

  /** 남은 날짜 순서는 오늘이 언제인지에 따라 달라지므로 화면에서 정렬한다. */
  list(): Dday[] {
    return this.db
      .prepare(
        `SELECT id, title, target_date AS targetDate, type, created_at AS createdAt
         FROM ddays ORDER BY created_at, rowid`
      )
      .all() as unknown as Dday[]
  }

  create({ title, targetDate, type }: DdayInput): Dday {
    const dday: Dday = {
      id: randomUUID(),
      title,
      targetDate,
      type,
      createdAt: new Date().toISOString()
    }
    this.db
      .prepare('INSERT INTO ddays (id, title, target_date, type, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(dday.id, title, targetDate, type, dday.createdAt)
    return dday
  }

  update(id: string, { title, targetDate, type }: DdayInput): void {
    const { changes } = this.db
      .prepare('UPDATE ddays SET title = ?, target_date = ?, type = ? WHERE id = ?')
      .run(title, targetDate, type, id)
    if (changes === 0) throw new NotFoundError()
  }

  remove(id: string): void {
    const { changes } = this.db.prepare('DELETE FROM ddays WHERE id = ?').run(id)
    if (changes === 0) throw new NotFoundError()
  }
}
