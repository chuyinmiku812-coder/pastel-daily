import { describe, expect, it } from 'vitest'
import { createTaskSchema, rangeSchema, TITLE_MAX, updateTaskSchema } from '../src/shared/task'

const valid = { title: '산책', date: '2026-12-19', category: 'personal' }

describe('입력값 검증', () => {
  it('앞뒤 공백을 지우고 기본값을 넣는다', () => {
    expect(createTaskSchema.parse({ ...valid, title: '  산책 ' })).toEqual({
      ...valid,
      priority: 'normal',
      repeatRule: null
    })
  })

  it.each([
    ['빈 제목', { title: '   ' }],
    ['너무 긴 제목', { title: '가'.repeat(TITLE_MAX + 1) }],
    ['없는 날짜', { date: '2026-02-30' }],
    ['모르는 분류', { category: 'etc' }],
    ['모르는 반복 규칙', { repeatRule: 'hourly' }],
    ['허용하지 않은 필드', { id: 'x' }]
  ])('%s을 거부한다', (_name, override) => {
    expect(createTaskSchema.safeParse({ ...valid, ...override }).success).toBe(false)
  })

  it('수정할 때 보내지 않은 값에 기본값을 채우지 않는다', () => {
    expect(updateTaskSchema.parse({ title: '새 제목' })).toEqual({ title: '새 제목' })
  })

  it('빈 수정 요청을 거부한다', () => {
    expect(updateTaskSchema.safeParse({}).success).toBe(false)
    expect(updateTaskSchema.safeParse({ title: undefined }).success).toBe(false)
  })

  it.each([
    ['2026-12-01', '2026-12-31', true],
    ['2026-12-31', '2026-12-01', false],
    ['2026-01-01', '2030-01-01', false]
  ])('조회 기간 %s ~ %s → %s', (from, to, expected) => {
    expect(rangeSchema.safeParse({ from, to }).success).toBe(expected)
  })
})
