import { DatabaseSync } from 'node:sqlite'

/**
 * 순서대로 한 번씩만 실행되는 스키마 변경 목록.
 * 이미 배포한 항목은 고치지 말고 새 항목을 뒤에 추가한다.
 */
const MIGRATIONS = [
  `CREATE TABLE tasks (
     id          TEXT PRIMARY KEY,
     title       TEXT NOT NULL,
     date        TEXT NOT NULL,
     category    TEXT NOT NULL CHECK (category IN ('personal', 'work')),
     priority    TEXT NOT NULL CHECK (priority IN ('low', 'normal', 'high')),
     completed   INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
     repeat_rule TEXT,
     created_at  TEXT NOT NULL,
     updated_at  TEXT NOT NULL
   ) STRICT;
   CREATE INDEX idx_tasks_date ON tasks (date);`,
  `CREATE TABLE settings (
     key   TEXT PRIMARY KEY,
     value TEXT NOT NULL
   ) STRICT;`,
  `ALTER TABLE tasks ADD COLUMN repeat_until TEXT;
   CREATE TABLE task_occurrences (
     task_id   TEXT NOT NULL REFERENCES tasks (id) ON DELETE CASCADE,
     date      TEXT NOT NULL,
     completed INTEGER NOT NULL CHECK (completed IN (0, 1)),
     skipped   INTEGER NOT NULL CHECK (skipped IN (0, 1)),
     PRIMARY KEY (task_id, date)
   ) STRICT;
   CREATE INDEX idx_task_occurrences_date ON task_occurrences (date);
   CREATE TABLE memos (
     id         TEXT PRIMARY KEY,
     title      TEXT NOT NULL,
     content    TEXT NOT NULL,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   ) STRICT;
   CREATE TABLE ddays (
     id          TEXT PRIMARY KEY,
     title       TEXT NOT NULL,
     target_date TEXT NOT NULL,
     type        TEXT NOT NULL CHECK (type IN ('anniversary', 'deadline')),
     created_at  TEXT NOT NULL
   ) STRICT;`
]

export function openDatabase(path: string): DatabaseSync {
  const db = new DatabaseSync(path)
  try {
    migrate(db)
    return db
  } catch (error) {
    db.close()
    throw error
  }
}

function migrate(db: DatabaseSync): void {
  const { user_version } = db.prepare('PRAGMA user_version').get() as { user_version: number }
  if (user_version > MIGRATIONS.length) {
    throw new Error('더 새로운 버전의 앱에서 만든 데이터입니다.')
  }
  for (let version = user_version; version < MIGRATIONS.length; version++) {
    transaction(db, () => {
      db.exec(MIGRATIONS[version])
      db.exec(`PRAGMA user_version = ${version + 1}`)
    })
  }
}

/** run이 끝까지 성공해야만 저장한다. */
export function transaction(db: DatabaseSync, run: () => void): void {
  db.exec('BEGIN IMMEDIATE')
  try {
    run()
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
