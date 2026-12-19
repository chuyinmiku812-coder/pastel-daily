import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { addDays } from '../shared/date'
import { occursOn, type RepeatRule } from '../shared/repeat'
import type {
  Category,
  CreateTaskData,
  DateRange,
  Priority,
  RemoveScope,
  Task,
  UpdateTaskInput
} from '../shared/task'
import { NotFoundError, UserError } from './errors'

interface TaskRow {
  id: string
  title: string
  /** 반복 일정에서는 시작일이다. */
  date: string
  category: Category
  priority: Priority
  completed: number
  repeat_rule: RepeatRule | null
  /** 반복을 그만둔 경우의 마지막 날짜(포함). */
  repeat_until: string | null
  created_at: string
  updated_at: string
}

/** 반복 일정에서 기본 상태와 달라진 날짜만 기록한다. */
interface OccurrenceRow {
  task_id: string
  date: string
  completed: number
  skipped: number
}

const toTask = (row: TaskRow, date = row.date, completed = row.completed === 1): Task => ({
  id: row.id,
  title: row.title,
  date,
  category: row.category,
  priority: row.priority,
  completed,
  repeatRule: row.repeat_rule,
  createdAt: row.created_at,
  updatedAt: row.updated_at
})

const hasOccurrence = (row: TaskRow, date: string): boolean =>
  row.repeat_rule === null
    ? row.date === date
    : (row.repeat_until === null || date <= row.repeat_until) &&
      occursOn(row.repeat_rule, row.date, date)

export class TaskRepository {
  constructor(private readonly db: DatabaseSync) {}

  /** 기간 안의 할 일을 우선순위가 높은 순서로. 반복 일정은 해당하는 날짜마다 펼쳐서 돌려준다. */
  list({ from, to }: DateRange): Task[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM tasks
         WHERE (repeat_rule IS NULL AND date BETWEEN ? AND ?)
            OR (repeat_rule IS NOT NULL AND date <= ?
                AND (repeat_until IS NULL OR repeat_until >= ?))
         ORDER BY CASE priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END,
                  created_at, rowid`
      )
      .all(from, to, to, from) as unknown as TaskRow[]
    const changes = this.db
      .prepare('SELECT * FROM task_occurrences WHERE date BETWEEN ? AND ?')
      .all(from, to) as unknown as OccurrenceRow[]
    const changeOf = new Map(changes.map((row) => [`${row.task_id} ${row.date}`, row]))

    const tasks: Task[] = []
    for (let date = from; date <= to; date = addDays(date, 1)) {
      for (const row of rows) {
        if (!hasOccurrence(row, date)) continue
        if (row.repeat_rule === null) {
          tasks.push(toTask(row))
          continue
        }
        const change = changeOf.get(`${row.id} ${date}`)
        if (!change?.skipped) tasks.push(toTask(row, date, change?.completed === 1))
      }
    }
    return tasks
  }

  create(data: CreateTaskData): Task {
    const id = randomUUID()
    const now = new Date().toISOString()
    // 평일 반복을 주말에 만들면 첫 일정이 실제로 오는 날부터 시작한다.
    let { date } = data
    while (data.repeatRule && !occursOn(data.repeatRule, data.date, date)) date = addDays(date, 1)
    this.db
      .prepare(
        `INSERT INTO tasks
           (id, title, date, category, priority, repeat_rule, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(id, data.title, date, data.category, data.priority, data.repeatRule, now, now)
    return toTask(this.row(id))
  }

  update(id: string, patch: UpdateTaskInput): void {
    const row = this.row(id)
    if (row.repeat_rule && patch.date) {
      throw new UserError('반복 일정은 다른 날짜로 옮길 수 없어요.')
    }
    const next = { ...row, ...patch }
    this.db
      .prepare(
        `UPDATE tasks SET title = ?, date = ?, category = ?, priority = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(next.title, next.date, next.category, next.priority, new Date().toISOString(), id)
  }

  setCompleted(id: string, date: string, completed: boolean): void {
    const row = this.occurrence(id, date)
    if (row.repeat_rule) this.setOccurrence(id, date, completed, false)
    else {
      this.db
        .prepare('UPDATE tasks SET completed = ?, updated_at = ? WHERE id = ?')
        .run(completed ? 1 : 0, new Date().toISOString(), id)
    }
  }

  remove(id: string, date: string, scope: RemoveScope): void {
    const row = this.occurrence(id, date)
    if (row.repeat_rule && scope === 'one') {
      this.setOccurrence(id, date, false, true)
    } else if (row.repeat_rule && date > row.date) {
      // 지난 기록은 남기고 전날까지로 끝낸다.
      this.db
        .prepare('UPDATE tasks SET repeat_until = ?, updated_at = ? WHERE id = ?')
        .run(addDays(date, -1), new Date().toISOString(), id)
    } else {
      this.db.prepare('DELETE FROM tasks WHERE id = ?').run(id)
    }
  }

  private setOccurrence(id: string, date: string, completed: boolean, skipped: boolean): void {
    this.db
      .prepare(
        `INSERT INTO task_occurrences (task_id, date, completed, skipped) VALUES (?, ?, ?, ?)
         ON CONFLICT (task_id, date)
         DO UPDATE SET completed = excluded.completed, skipped = excluded.skipped`
      )
      .run(id, date, completed ? 1 : 0, skipped ? 1 : 0)
  }

  private row(id: string): TaskRow {
    const row = this.db.prepare('SELECT * FROM tasks WHERE id = ?').get(id)
    if (!row) throw new NotFoundError()
    return row as unknown as TaskRow
  }

  /** 그 날짜에 실제로 보이는 할 일인지 확인한 뒤 돌려준다. */
  private occurrence(id: string, date: string): TaskRow {
    const row = this.row(id)
    const skipped = this.db
      .prepare('SELECT 1 FROM task_occurrences WHERE task_id = ? AND date = ? AND skipped = 1')
      .get(id, date)
    if (skipped || !hasOccurrence(row, date)) throw new NotFoundError()
    return row
  }
}
