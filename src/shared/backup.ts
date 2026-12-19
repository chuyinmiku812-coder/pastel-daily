import { z } from 'zod'
import { ddaySchema } from './dday'
import { memoSchema } from './memo'
import { REPEAT_RULES } from './repeat'
import { createTaskSchema, dateSchema, idSchema } from './task'

const BACKUP_VERSION = 1

const timestamp = z.iso.datetime()

const backupDataSchema = z
  .object({
    tasks: z.array(
      z.object({
        ...createTaskSchema.shape,
        id: idSchema,
        completed: z.boolean(),
        repeatRule: z.enum(REPEAT_RULES).nullable(),
        repeatUntil: dateSchema.nullable(),
        createdAt: timestamp,
        updatedAt: timestamp
      })
    ),
    occurrences: z.array(
      z.object({
        taskId: idSchema,
        date: dateSchema,
        completed: z.boolean(),
        skipped: z.boolean()
      })
    ),
    memos: z.array(
      z.object({
        ...memoSchema.shape,
        id: idSchema,
        createdAt: timestamp,
        updatedAt: timestamp
      })
    ),
    ddays: z.array(z.object({ ...ddaySchema.shape, id: idSchema, createdAt: timestamp }))
  })
  .refine(({ tasks, occurrences, memos, ddays }) => {
    const unique = (keys: string[]): boolean => new Set(keys).size === keys.length
    const taskIds = new Set(tasks.map((task) => task.id))
    return (
      unique(tasks.map((task) => task.id)) &&
      unique(memos.map((memo) => memo.id)) &&
      unique(ddays.map((dday) => dday.id)) &&
      unique(occurrences.map(({ taskId, date }) => `${taskId} ${date}`)) &&
      occurrences.every(({ taskId }) => taskIds.has(taskId))
    )
  })

const headerSchema = z.object({ app: z.literal('pastel-daily'), version: z.int().positive() })

export type BackupData = z.infer<typeof backupDataSchema>

export interface BackupCounts {
  tasks: number
  memos: number
  ddays: number
}

export type ParsedBackup = { ok: true; data: BackupData } | { ok: false; message: string }

export const countBackup = ({ tasks, memos, ddays }: BackupData): BackupCounts => ({
  tasks: tasks.length,
  memos: memos.length,
  ddays: ddays.length
})

export function serializeBackup(data: BackupData, now: Date): string {
  const header = { app: 'pastel-daily', version: BACKUP_VERSION, exportedAt: now.toISOString() }
  return JSON.stringify({ ...header, data }, null, 2)
}

/** 파일 내용을 끝까지 검사한다. 하나라도 잘못됐으면 일부만 복원하지 않고 전체를 거부한다. */
export function parseBackup(text: string): ParsedBackup {
  let json: unknown
  try {
    json = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    return { ok: false, message: '읽을 수 없는 파일이에요. 백업 파일이 맞는지 확인해 주세요.' }
  }
  const header = headerSchema.safeParse(json)
  if (!header.success) return { ok: false, message: 'Pastel Daily 백업 파일이 아니에요.' }
  if (header.data.version > BACKUP_VERSION) {
    return { ok: false, message: '더 새로운 버전에서 만든 백업이에요. 앱을 업데이트해 주세요.' }
  }
  const data = backupDataSchema.safeParse((json as { data?: unknown }).data)
  if (!data.success) {
    return { ok: false, message: '백업 파일의 내용이 손상되어 복원하지 않았어요.' }
  }
  return { ok: true, data: data.data }
}
