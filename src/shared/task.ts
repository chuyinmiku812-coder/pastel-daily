import { z } from 'zod'
import { diffDays, isDateKey } from './date'
import { REPEAT_RULES, type RepeatRule } from './repeat'

export const TITLE_MAX = 200
const RANGE_MAX_DAYS = 62

const title = z
  .string()
  .trim()
  .min(1, '할 일을 입력해 주세요.')
  .max(TITLE_MAX, `할 일은 ${TITLE_MAX}자까지 쓸 수 있어요.`)
const category = z.enum(['personal', 'work'])
const priority = z.enum(['low', 'normal', 'high'])

export const dateSchema = z.string().refine(isDateKey, '올바른 날짜가 아니에요.')
export const idSchema = z.uuid('항목을 찾을 수 없어요.')

/** 달력 한 화면 정도만 허용해, 큰 범위로 앱이 멈추는 일을 막는다. */
export const rangeSchema = z
  .strictObject({ from: dateSchema, to: dateSchema })
  .refine(({ from, to }) => {
    const days = diffDays(from, to)
    return days >= 0 && days <= RANGE_MAX_DAYS
  }, '조회할 기간을 확인해 주세요.')

export const createTaskSchema = z.strictObject({
  title,
  date: dateSchema,
  category,
  priority: priority.default('normal'),
  repeatRule: z.enum(REPEAT_RULES).nullable().default(null)
})

export const updateTaskSchema = z
  .strictObject({
    title: title.optional(),
    date: dateSchema.optional(),
    category: category.optional(),
    priority: priority.optional()
  })
  .refine((patch) => Object.values(patch).some((v) => v !== undefined), '변경할 내용이 없어요.')

/** 반복 일정을 지우는 범위: 그 날만, 또는 그 날부터 뒤로 모두. */
export const removeScopeSchema = z.enum(['one', 'following'])

export type Category = z.infer<typeof category>
export type Priority = z.infer<typeof priority>
export type DateRange = z.infer<typeof rangeSchema>
export type CreateTaskInput = z.input<typeof createTaskSchema>
export type CreateTaskData = z.output<typeof createTaskSchema>
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>
export type RemoveScope = z.infer<typeof removeScopeSchema>

/** 특정 날짜의 할 일. 반복 일정은 날짜마다 같은 id에 date와 completed만 다르게 나온다. */
export interface Task {
  id: string
  title: string
  date: string
  category: Category
  priority: Priority
  completed: boolean
  repeatRule: RepeatRule | null
  createdAt: string
  updatedAt: string
}
