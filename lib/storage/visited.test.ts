import { describe, expect, test } from 'vitest'
import type { CourseEntry, CourseInput } from '../course/types'
import { SEOUL_STATION_PLACE_ID } from '../places/default-origin'
import { INITIAL_INPUT } from '../places/edit-input'
import { courseKey, loadVisited, saveVisited } from './visited'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    keys: () => [...data.keys()],
  }
}

const ref = (placeId: string, query = `검색어${placeId}`) => ({ kind: 'kakao' as const, placeId, query })
const entry = (placeId: string, over: Partial<CourseEntry> = {}): CourseEntry => ({
  ref: ref(placeId),
  stayMinutes: 60,
  pin: 'none',
  hardByTransit: false,
  ...over,
})
const input: CourseInput = { ...INITIAL_INPUT, entries: [entry('1'), entry('2')] }

describe('같은 코스인지', () => {
  test.each<[string, CourseInput]>([
    ['출발 시각', { ...input, departure: { mode: 'set', minuteOfDay: 600 } }],
    ['넣은 순서', { ...input, entries: [entry('2'), entry('1')] }],
    ['검색어', { ...input, entries: [entry('1', { ref: ref('1', '다른 말') }), entry('2')] }],
    ['목적지를 출발지와 같은 곳으로 직접 고름', { ...input, destination: { kind: 'default-origin' } }],
    ['같은 서울역을 검색해서 넣음', { ...input, origin: ref(SEOUL_STATION_PLACE_ID!) }],
  ])('%s만 다르면 같은 코스다', (_label, other) => {
    expect(courseKey(other)).toBe(courseKey(input))
  })

  test.each<[string, CourseInput]>([
    ['장소', { ...input, entries: [entry('1'), entry('3')] }],
    ['장소 수', { ...input, entries: [entry('1')] }],
    ['출발지', { ...input, origin: ref('9') }],
    ['목적지', { ...input, destination: ref('9') }],
    ['머무는 시간', { ...input, entries: [entry('1', { stayMinutes: 90 }), entry('2')] }],
    ['고정', { ...input, entries: [entry('1', { pin: 'last' }), entry('2')] }],
    ['가기 어려운 곳', { ...input, entries: [entry('1', { hardByTransit: true }), entry('2')] }],
  ])('%s이(가) 다르면 다른 코스다', (_label, other) => {
    expect(courseKey(other)).not.toBe(courseKey(input))
  })
})

describe('체크 저장', () => {
  test('코스마다 따로 저장하고 다시 읽는다', () => {
    const storage = memoryStorage()
    saveVisited('가', ['1', '2'], storage)
    saveVisited('나', ['3'], storage)
    saveVisited('가', ['1'], storage)
    expect(loadVisited('가', storage)).toEqual(['1'])
    expect(loadVisited('나', storage)).toEqual(['3'])
    expect(loadVisited('다', storage)).toEqual([])
  })

  test('최근에 쓴 10개만 남긴다', () => {
    const storage = memoryStorage()
    for (let i = 0; i < 11; i++) saveVisited(`코스${i}`, ['1'], storage)
    expect(loadVisited('코스0', storage)).toEqual([])
    expect(loadVisited('코스1', storage)).toEqual(['1'])
    expect(loadVisited('코스10', storage)).toEqual(['1'])
  })

  test.each(['{깨짐', '[]', '{"version":0,"courses":[]}', '{"version":1,"courses":[{"key":"가","placeIds":[1]}]}'])(
    '맞지 않는 값은 버린다: %s',
    (raw) => {
      const storage = memoryStorage()
      saveVisited('가', ['1'], storage)
      storage.setItem(storage.keys()[0], raw)
      expect(loadVisited('가', storage)).toEqual([])
      saveVisited('가', ['2'], storage)
      expect(loadVisited('가', storage)).toEqual(['2'])
    },
  )

  test('저장소를 쓸 수 없어도 오류를 내지 않는다', () => {
    const blocked = () => {
      throw new Error('막힘')
    }
    for (const storage of [{ getItem: blocked, setItem: blocked }, null]) {
      expect(loadVisited('가', storage)).toEqual([])
      expect(() => saveVisited('가', ['1'], storage)).not.toThrow()
    }
  })
})
