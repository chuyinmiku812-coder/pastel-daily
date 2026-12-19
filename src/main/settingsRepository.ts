import type { DatabaseSync } from 'node:sqlite'
import { z } from 'zod'
import { THEMES } from '../shared/settings'

const bounds = z.object({
  x: z.int(),
  y: z.int(),
  width: z.int().positive(),
  height: z.int().positive()
})

const schemas = {
  alwaysOnTop: z.boolean(),
  theme: z.enum(THEMES),
  windowBounds: bounds.nullable(),
  trayNoticeShown: z.boolean()
}

type StoredSettings = { [K in keyof typeof schemas]: z.infer<(typeof schemas)[K]> }

const DEFAULTS: StoredSettings = {
  alwaysOnTop: true,
  theme: 'pink',
  windowBounds: null,
  trayNoticeShown: false
}

/** 앱 설정을 key/JSON 값으로 저장한다. 저장된 값이 깨졌으면 기본값을 쓴다. */
export class SettingsRepository {
  constructor(private readonly db: DatabaseSync) {}

  get<K extends keyof StoredSettings>(key: K): StoredSettings[K] {
    const row = this.db.prepare('SELECT value FROM settings WHERE key = ?').get(key)
    if (!row) return DEFAULTS[key]
    try {
      return schemas[key].parse(JSON.parse(row['value'] as string)) as StoredSettings[K]
    } catch {
      return DEFAULTS[key]
    }
  }

  set<K extends keyof StoredSettings>(key: K, value: StoredSettings[K]): void {
    this.db
      .prepare(
        `INSERT INTO settings (key, value) VALUES (?, ?)
         ON CONFLICT (key) DO UPDATE SET value = excluded.value`
      )
      .run(key, JSON.stringify(value))
  }
}
