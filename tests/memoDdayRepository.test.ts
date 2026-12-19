import { beforeEach, describe, expect, it, vi } from 'vitest'
import { openDatabase } from '../src/main/database'
import { DdayRepository } from '../src/main/ddayRepository'
import { NotFoundError } from '../src/main/errors'
import { MemoRepository } from '../src/main/memoRepository'

describe('MemoRepository', () => {
  let memos: MemoRepository
  beforeEach(() => {
    memos = new MemoRepository(openDatabase(':memory:'))
  })

  it('최근에 고친 메모를 먼저 보여준다', () => {
    vi.useFakeTimers({ now: 0 })
    const first = memos.create({ title: '', content: '첫째' })
    vi.advanceTimersByTime(1000)
    memos.create({ title: '둘째', content: '' })
    vi.advanceTimersByTime(1000)
    memos.update(first.id, { title: '', content: '고친 첫째\n줄바꿈' })
    vi.useRealTimers()
    expect(memos.list().map((m) => m.content || m.title)).toEqual(['고친 첫째\n줄바꿈', '둘째'])
  })

  it('삭제한 메모는 고칠 수 없다', () => {
    const memo = memos.create({ title: '', content: '' })
    memos.remove(memo.id)
    expect(memos.list()).toEqual([])
    expect(() => memos.update(memo.id, { title: '', content: 'x' })).toThrow(NotFoundError)
  })
})

it('DdayRepository는 등록, 수정, 삭제한다', () => {
  const ddays = new DdayRepository(openDatabase(':memory:'))
  const dday = ddays.create({ title: '마감', targetDate: '2026-12-31', type: 'deadline' })
  expect(ddays.list()).toEqual([dday])
  ddays.update(dday.id, { title: '생일', targetDate: '2020-01-02', type: 'anniversary' })
  expect(ddays.list()[0]).toMatchObject({ title: '생일', type: 'anniversary' })
  ddays.remove(dday.id)
  expect(ddays.list()).toEqual([])
  expect(() => ddays.remove(dday.id)).toThrow(NotFoundError)
})
