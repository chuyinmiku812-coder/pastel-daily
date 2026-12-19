import { describe, expect, it } from 'vitest'
import { openDatabase } from '../src/main/database'
import { SettingsRepository } from '../src/main/settingsRepository'

describe('SettingsRepository', () => {
  it('저장한 적 없으면 기본값을 준다', () => {
    const settings = new SettingsRepository(openDatabase(':memory:'))
    expect(settings.get('alwaysOnTop')).toBe(true)
    expect(settings.get('windowBounds')).toBeNull()
  })

  it('같은 설정을 다시 저장하면 덮어쓴다', () => {
    const settings = new SettingsRepository(openDatabase(':memory:'))
    settings.set('alwaysOnTop', false)
    settings.set('windowBounds', { x: -5, y: 0, width: 400, height: 600 })
    settings.set('windowBounds', { x: 10, y: 20, width: 400, height: 600 })
    expect(settings.get('alwaysOnTop')).toBe(false)
    expect(settings.get('windowBounds')).toEqual({ x: 10, y: 20, width: 400, height: 600 })
  })

  it.each(['{깨진 JSON', '"문자열"', '{"x":1}'])('잘못 저장된 값 %s은 기본값으로 대신한다', (value) => {
    const db = openDatabase(':memory:')
    db.prepare('INSERT INTO settings VALUES (?, ?)').run('windowBounds', value)
    expect(new SettingsRepository(db).get('windowBounds')).toBeNull()
  })
})
