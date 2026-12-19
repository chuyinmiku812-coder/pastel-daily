import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import type { Memo, MemoInput } from '../shared/memo'
import { NotFoundError } from './errors'

const COLUMNS = 'id, title, content, created_at AS createdAt, updated_at AS updatedAt'

export class MemoRepository {
  constructor(private readonly db: DatabaseSync) {}

  /** 최근에 고친 메모부터. */
  list(): Memo[] {
    return this.db
      .prepare(`SELECT ${COLUMNS} FROM memos ORDER BY updated_at DESC, rowid DESC`)
      .all() as unknown as Memo[]
  }

  create({ title, content }: MemoInput): Memo {
    const now = new Date().toISOString()
    const memo: Memo = { id: randomUUID(), title, content, createdAt: now, updatedAt: now }
    this.db
      .prepare('INSERT INTO memos (id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
      .run(memo.id, title, content, now, now)
    return memo
  }

  update(id: string, { title, content }: MemoInput): void {
    const { changes } = this.db
      .prepare('UPDATE memos SET title = ?, content = ?, updated_at = ? WHERE id = ?')
      .run(title, content, new Date().toISOString(), id)
    if (changes === 0) throw new NotFoundError()
  }

  remove(id: string): void {
    const { changes } = this.db.prepare('DELETE FROM memos WHERE id = ?').run(id)
    if (changes === 0) throw new NotFoundError()
  }
}
