import { describe, expect, it } from 'vitest'
import { resolveBounds } from '../src/main/windowBounds'

const main = { x: 0, y: 0, width: 1920, height: 1040 }
const right = { x: 1920, y: 0, width: 1920, height: 1040 }
const left = { x: -1280, y: 0, width: 1280, height: 984 }

describe('창 위치 복원', () => {
  it('저장된 위치가 없으면 주 모니터 가운데에 연다', () => {
    expect(resolveBounds(null, [main])).toEqual({ x: 670, y: 95, width: 580, height: 850 })
  })

  it('작은 화면에서는 기본 크기를 화면에 맞춘다', () => {
    expect(resolveBounds(null, [{ x: 0, y: 0, width: 1366, height: 728 }]).height).toBe(728)
  })

  it.each([
    ['주 모니터', { x: 1300, y: 50, width: 500, height: 700 }],
    ['오른쪽 모니터', { x: 2500, y: 100, width: 500, height: 700 }],
    ['좌표가 음수인 왼쪽 모니터', { x: -900, y: 100, width: 500, height: 700 }]
  ])('%s의 위치와 크기를 그대로 되살린다', (_name, saved) => {
    expect(resolveBounds(saved, [main, right, left])).toEqual(saved)
  })

  it('모니터를 뽑았으면 주 모니터로 돌아온다', () => {
    const saved = { x: 2500, y: 100, width: 500, height: 700 }
    expect(resolveBounds(saved, [main])).toEqual(resolveBounds(null, [main]))
  })

  it('화면 밖으로 걸친 창은 안쪽으로 옮긴다', () => {
    const saved = { x: 1800, y: -30, width: 500, height: 700 }
    expect(resolveBounds(saved, [main])).toEqual({ x: 1420, y: 0, width: 500, height: 700 })
  })

  it('해상도가 작아졌으면 크기도 줄인다', () => {
    const saved = { x: 0, y: 0, width: 1500, height: 1000 }
    const small = { x: 0, y: 0, width: 1280, height: 680 }
    expect(resolveBounds(saved, [small])).toEqual(small)
  })
})
