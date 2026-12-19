import { z } from 'zod'

export const MEMO_TITLE_MAX = 100
export const MEMO_CONTENT_MAX = 20_000

export const memoSchema = z.strictObject({
  title: z.string().max(MEMO_TITLE_MAX, `제목은 ${MEMO_TITLE_MAX}자까지 쓸 수 있어요.`),
  content: z.string().max(MEMO_CONTENT_MAX, `메모는 ${MEMO_CONTENT_MAX}자까지 쓸 수 있어요.`)
})

export type MemoInput = z.infer<typeof memoSchema>

export interface Memo extends MemoInput {
  id: string
  createdAt: string
  updatedAt: string
}
