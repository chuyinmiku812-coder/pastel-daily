export interface Bounds {
  x: number
  y: number
  width: number
  height: number
}

export const DEFAULT_SIZE = { width: 580, height: 850 }
export const MIN_SIZE = { width: 380, height: 520 }

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(value, max))

const overlap = (a: Bounds, b: Bounds): number =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y))

export function defaultBounds(area: Bounds): Bounds {
  const width = Math.min(DEFAULT_SIZE.width, area.width)
  const height = Math.min(DEFAULT_SIZE.height, area.height)
  return {
    x: area.x + Math.round((area.width - width) / 2),
    y: area.y + Math.round((area.height - height) / 2),
    width,
    height
  }
}

/**
 * 저장해 둔 위치를 지금 연결된 모니터에 맞춘다.
 * 모니터를 뽑았거나 해상도가 바뀌어도 창이 화면 밖에 숨지 않게 한다.
 * @param areas 작업 영역 목록. 첫 번째가 주 모니터다.
 */
export function resolveBounds(saved: Bounds | null, areas: [Bounds, ...Bounds[]]): Bounds {
  if (!saved) return defaultBounds(areas[0])
  const area = areas.reduce((best, next) =>
    overlap(saved, next) > overlap(saved, best) ? next : best
  )
  if (overlap(saved, area) === 0) return defaultBounds(areas[0])

  const width = Math.min(Math.max(saved.width, MIN_SIZE.width), area.width)
  const height = Math.min(Math.max(saved.height, MIN_SIZE.height), area.height)
  return {
    x: clamp(saved.x, area.x, area.x + area.width - width),
    y: clamp(saved.y, area.y, area.y + area.height - height),
    width,
    height
  }
}
