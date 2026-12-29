import { expect, test } from 'vitest'
import { INITIAL_INPUT, putPlace } from '../places/edit-input'
import { clearConfirmed, loadConfirmed, saveConfirmed } from './confirmed'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}

const input = putPlace(INITIAL_INPUT, { kind: 'add' }, { kind: 'kakao', placeId: '1', query: '궁' })

test('저장하고, 읽고, 지운다', () => {
  const storage = memoryStorage()
  expect(loadConfirmed(storage)).toBeNull()
  saveConfirmed({ kind: 'less-walk', input }, storage)
  expect(loadConfirmed(storage)).toEqual({ kind: 'less-walk', input })
  clearConfirmed(storage)
  expect(loadConfirmed(storage)).toBeNull()
})

test('저장소를 쓸 수 없어도 오류를 내지 않는다', () => {
  const blocked = () => {
    throw new Error('막힘')
  }
  const broken = { getItem: blocked, setItem: blocked, removeItem: blocked }
  for (const storage of [broken, null]) {
    expect(loadConfirmed(storage)).toBeNull()
    expect(() => saveConfirmed({ kind: 'fast', input }, storage)).not.toThrow()
    expect(() => clearConfirmed(storage)).not.toThrow()
  }
})
