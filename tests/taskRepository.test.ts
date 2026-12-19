import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDatabase } from '../src/main/database'
import { NotFoundError, UserError } from '../src/main/errors'
import { TaskRepository } from '../src/main/taskRepository'

const base = {
  date: '2026-12-19',
  category: 'personal',
  priority: 'normal',
  repeatRule: null
} as const

let dir: string
let db: DatabaseSync
let tasks: TaskRepository

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'pastel-'))
  db = openDatabase(join(dir, 'test.db'))
  tasks = new TaskRepository(db)
})
afterEach(() => {
  if (db.isOpen) db.close()
  rmSync(dir, { recursive: true, force: true })
})

const on = (date: string) => tasks.list({ from: date, to: date })
const datesOf = (from: string, to: string) => tasks.list({ from, to }).map((t) => t.date)

describe('한 번만 하는 일', () => {
  it('해당 날짜의 할 일만 추가한 순서로 보여준다', () => {
    tasks.create({ ...base, title: '하나' })
    tasks.create({ ...base, title: '둘' })
    tasks.create({ ...base, title: '내일', date: '2026-12-20' })
    expect(on('2026-12-19').map((t) => t.title)).toEqual(['하나', '둘'])
  })

  it('우선순위가 높은 일부터, 같으면 추가한 순서로 보여준다', () => {
    for (const [title, priority] of [
      ['낮음', 'low'],
      ['보통1', 'normal'],
      ['높음', 'high'],
      ['보통2', 'normal']
    ] as const) {
      tasks.create({ ...base, title, priority })
    }
    expect(on(base.date).map((t) => t.title)).toEqual(['높음', '보통1', '보통2', '낮음'])
  })

  it('보낸 값만 수정하고 완료 상태는 그대로 둔다', () => {
    const task = tasks.create({ ...base, title: '보고서', category: 'work', priority: 'high' })
    tasks.setCompleted(task.id, task.date, true)
    tasks.update(task.id, { title: '새 보고서' })
    expect(on(task.date)[0]).toMatchObject({
      title: '새 보고서',
      category: 'work',
      priority: 'high',
      completed: true
    })
  })

  it('날짜를 바꾸면 그 날짜 목록으로 옮겨진다', () => {
    const task = tasks.create({ ...base, title: '이동' })
    tasks.update(task.id, { date: '2026-12-20' })
    expect(on('2026-12-19')).toEqual([])
    expect(on('2026-12-20')).toHaveLength(1)
  })

  it('삭제하고, 없는 항목은 오류로 알린다', () => {
    const task = tasks.create({ ...base, title: '삭제' })
    tasks.remove(task.id, task.date, 'one')
    expect(on(base.date)).toEqual([])
    expect(() => tasks.remove(task.id, task.date, 'one')).toThrow(NotFoundError)
    expect(() => tasks.update(task.id, { title: 'x' })).toThrow(NotFoundError)
    expect(() => tasks.setCompleted(task.id, task.date, true)).toThrow(NotFoundError)
  })

  it('따옴표나 SQL이 들어간 제목도 글자 그대로 저장한다', () => {
    const title = "'); DROP TABLE tasks; -- 🌸"
    tasks.create({ ...base, title })
    expect(on(base.date)[0].title).toBe(title)
  })
})

describe('반복 일정', () => {
  const weekly = () => tasks.create({ ...base, title: '청소', repeatRule: 'weekly' })

  it('기간 안의 날짜마다 나타난다', () => {
    weekly()
    expect(datesOf('2026-12-01', '2026-12-31')).toEqual(['2026-12-19', '2026-12-26'])
    expect(datesOf('2027-01-01', '2027-01-10')).toEqual(['2027-01-02', '2027-01-09'])
  })

  it('완료는 그 날짜에만 적용된다', () => {
    const task = weekly()
    tasks.setCompleted(task.id, '2026-12-26', true)
    expect(on('2026-12-19')[0].completed).toBe(false)
    expect(on('2026-12-26')[0].completed).toBe(true)
    tasks.setCompleted(task.id, '2026-12-26', false)
    expect(on('2026-12-26')[0].completed).toBe(false)
  })

  it('이 날만 지우면 나머지는 남는다', () => {
    const task = weekly()
    tasks.remove(task.id, '2026-12-19', 'one')
    expect(datesOf('2026-12-19', '2027-01-03')).toEqual(['2026-12-26', '2027-01-02'])
    expect(() => tasks.setCompleted(task.id, '2026-12-19', true)).toThrow(NotFoundError)
  })

  it('이 날부터 지우면 지난 기록은 남는다', () => {
    const task = weekly()
    tasks.setCompleted(task.id, '2026-12-19', true)
    tasks.remove(task.id, '2026-12-26', 'following')
    expect(datesOf('2026-12-01', '2027-01-31')).toEqual(['2026-12-19'])
    expect(on('2026-12-19')[0].completed).toBe(true)
  })

  it('첫 날부터 모두 지우면 날짜별 기록까지 사라진다', () => {
    const task = weekly()
    tasks.setCompleted(task.id, '2026-12-26', true)
    tasks.remove(task.id, '2026-12-19', 'following')
    expect(db.prepare('SELECT count(*) AS n FROM tasks').get()).toEqual({ n: 0 })
    expect(db.prepare('SELECT count(*) AS n FROM task_occurrences').get()).toEqual({ n: 0 })
  })

  it('일정이 없는 날짜의 완료 요청은 거부한다', () => {
    const task = weekly()
    expect(() => tasks.setCompleted(task.id, '2026-12-20', true)).toThrow(NotFoundError)
  })

  it('다른 날짜로 옮길 수 없다', () => {
    const task = weekly()
    expect(() => tasks.update(task.id, { date: '2026-12-20' })).toThrow(UserError)
  })

  it('평일 반복을 토요일에 만들면 월요일부터 시작한다', () => {
    const task = tasks.create({ ...base, title: '출근', repeatRule: 'weekdays' })
    expect(task.date).toBe('2026-12-21')
  })
})

describe('파일 저장', () => {
  it('닫았다 다시 열어도 데이터가 남는다', () => {
    const task = tasks.create({ ...base, title: '유지' })
    db.close()
    db = openDatabase(join(dir, 'test.db'))
    tasks = new TaskRepository(db)
    expect(on(base.date)).toEqual([task])
  })

  it('더 새로운 버전의 데이터는 열지 않는다', () => {
    db.exec('PRAGMA user_version = 999')
    db.close()
    expect(() => openDatabase(join(dir, 'test.db'))).toThrow()
  })
})
