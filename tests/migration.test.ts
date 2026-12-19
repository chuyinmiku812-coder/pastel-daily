import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { expect, it } from 'vitest'
import { openDatabase } from '../src/main/database'
import { SettingsRepository } from '../src/main/settingsRepository'
import { TaskRepository } from '../src/main/taskRepository'

// Phase 1 앱이 실제로 만들던 표. 앱 코드를 고쳐도 이 내용은 바꾸지 않는다.
const V1 = `
  CREATE TABLE tasks (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, date TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('personal', 'work')),
    priority TEXT NOT NULL CHECK (priority IN ('low', 'normal', 'high')),
    completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
    repeat_rule TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  ) STRICT;
  CREATE INDEX idx_tasks_date ON tasks (date);
  INSERT INTO tasks VALUES
    ('a', '기존 할 일', '2026-12-19', 'work', 'normal', 1, NULL, '2026-12-19', '2026-12-19');
  PRAGMA user_version = 1;`
const V2 = `${V1}
  CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
  INSERT INTO settings VALUES ('alwaysOnTop', 'false');
  PRAGMA user_version = 2;`

it.each([
  ['Phase 1', V1, true],
  ['Phase 2', V2, false]
])('%s에서 만든 데이터를 잃지 않고 새 구조로 올린다', (_name, schema, alwaysOnTop) => {
  const dir = mkdtempSync(join(tmpdir(), 'pastel-'))
  try {
    const path = join(dir, 'old.db')
    const old = new DatabaseSync(path)
    old.exec(schema)
    old.close()

    const db = openDatabase(path)
    const [task] = new TaskRepository(db).list({ from: '2026-12-19', to: '2026-12-19' })
    expect(task).toMatchObject({ title: '기존 할 일', completed: true, repeatRule: null })
    expect(new SettingsRepository(db).get('alwaysOnTop')).toBe(alwaysOnTop)
    db.close()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
