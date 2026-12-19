import { writeFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { beforeEach, describe, expect, it } from 'vitest'
import { BackupRepository } from '../src/main/backupRepository'
import { openDatabase } from '../src/main/database'
import { DdayRepository } from '../src/main/ddayRepository'
import { MemoRepository } from '../src/main/memoRepository'
import { TaskRepository } from '../src/main/taskRepository'
import { type BackupData, parseBackup, serializeBackup } from '../src/shared/backup'

const now = new Date('2026-12-20T00:00:00Z')
const EMPTY: BackupData = { tasks: [], occurrences: [], memos: [], ddays: [] }

function fill(db: DatabaseSync): void {
  const tasks = new TaskRepository(db)
  const base = { date: '2026-12-19', category: 'work', priority: 'high' } as const
  const once = tasks.create({ ...base, title: '한 번 "따옴표" 🌸', repeatRule: null })
  tasks.setCompleted(once.id, once.date, true)
  const weekly = tasks.create({ ...base, title: '매주', repeatRule: 'weekly' })
  tasks.setCompleted(weekly.id, '2026-12-19', true)
  tasks.remove(weekly.id, '2026-12-26', 'one')
  tasks.remove(weekly.id, '2027-01-09', 'following')
  new MemoRepository(db).create({ title: '', content: '줄\n바꿈' })
  new DdayRepository(db).create({ title: '생일', targetDate: '2000-02-29', type: 'anniversary' })
}

describe('백업과 복원', () => {
  let source: BackupRepository
  let data: BackupData

  beforeEach(() => {
    const db = openDatabase(':memory:')
    fill(db)
    source = new BackupRepository(db)
    data = source.read()
  })

  it('내보낸 파일을 다른 컴퓨터에서 복원하면 완전히 같다', () => {
    const parsed = parseBackup(serializeBackup(data, now))
    if (!parsed.ok) throw new Error(parsed.message)
    const db = openDatabase(':memory:')
    new TaskRepository(db).create({
      title: '사라질 일',
      date: '2026-12-19',
      category: 'personal',
      priority: 'normal',
      repeatRule: null
    })
    new BackupRepository(db).replace(parsed.data)
    expect(new BackupRepository(db).read()).toEqual(data)
    const dates = new TaskRepository(db)
      .list({ from: '2026-12-19', to: '2027-01-31' })
      .map((task) => `${task.date} ${task.completed}`)
    expect(dates).toEqual(['2026-12-19 true', '2026-12-19 true', '2027-01-02 false'])
  })

  it('메모장이 붙이는 BOM이 있어도 읽는다', () => {
    expect(parseBackup(`\uFEFF${serializeBackup(data, now)}`).ok).toBe(true)
  })

  const edit = (change: (file: { version: number; data: BackupData }) => void): string => {
    const file = JSON.parse(serializeBackup(data, now))
    change(file)
    return JSON.stringify(file)
  }

  it.each<[string, () => string, RegExp]>([
    ['JSON이 아닌 파일', () => 'hello', /읽을 수 없는/],
    ['중간에 잘린 파일', () => serializeBackup(data, now).slice(0, -20), /읽을 수 없는/],
    ['다른 프로그램의 JSON', () => '{"tasks":[]}', /백업 파일이 아니에요/],
    ['배열', () => '[]', /백업 파일이 아니에요/],
    ['더 새로운 버전', () => edit((f) => (f.version = 99)), /새로운 버전/],
    ['없는 날짜', () => edit((f) => (f.data.tasks[0].date = '2026-02-30')), /손상/],
    ['중복된 할 일', () => edit((f) => f.data.tasks.push(f.data.tasks[0])), /손상/],
    ['주인 없는 완료 기록', () => edit((f) => f.data.tasks.pop()), /손상/],
    ['빠진 항목', () => edit((f) => Reflect.deleteProperty(f.data, 'memos')), /손상/]
  ])('%s은 거부한다', (_name, text, message) => {
    const parsed = parseBackup(text())
    expect(parsed.ok).toBe(false)
    if (!parsed.ok) expect(parsed.message).toMatch(message)
  })

  it('복원 도중 실패하면 원래 데이터가 그대로 남는다', () => {
    const broken = { ...data, ddays: [data.ddays[0], data.ddays[0]] }
    expect(() => source.replace(broken)).toThrow()
    expect(source.read()).toEqual(data)
  })

  it('초기화하면 모두 비운다', () => {
    source.replace(EMPTY)
    expect(source.read()).toEqual(EMPTY)
  })
})

it('손상된 DB 파일은 오류로 알리고 파일을 건드리지 않는다', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pastel-'))
  try {
    const path = join(dir, 'broken.db')
    writeFileSync(path, 'SQLite가 아닌 내용'.repeat(200))
    const before = readFileSync(path)
    expect(() => openDatabase(path)).toThrow()
    expect(readFileSync(path).equals(before)).toBe(true)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
