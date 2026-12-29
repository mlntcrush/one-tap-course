import { describe, expect, test } from 'vitest'
import type { CourseInput } from '../course/types'
import { SEOUL_STATION_PLACE_ID } from './default-origin'
import { INITIAL_INPUT, putPlace, removeEntry, takenPlaceIds, updateEntry } from './edit-input'

const ref = (placeId: string) => ({ kind: 'kakao', placeId, query: `검색어${placeId}` }) as const
const add = (input: CourseInput, ...ids: string[]) =>
  ids.reduce((acc, id) => putPlace(acc, { kind: 'add' }, ref(id)), input)
const ids = (input: CourseInput) => input.entries.map((e) => e.ref.placeId)

test('기본값: 서울역에서 지금 출발해 돌아온다 (IN-10, IN-11)', () => {
  expect(INITIAL_INPUT).toEqual({
    origin: { kind: 'default-origin' },
    destination: { kind: 'same-as-origin' },
    departure: { mode: 'now' },
    entries: [],
  })
})

test('넣은 순서대로 뒤에 더하고 1시간 머문다 (IN-13)', () => {
  const input = add(INITIAL_INPUT, '1', '2')
  expect(ids(input)).toEqual(['1', '2'])
  expect(input.entries[0]).toEqual({ ref: ref('1'), stayMinutes: 60, pin: 'none', hardByTransit: false })
})

test('7곳까지만 넣는다 (IN-2)', () => {
  const input = add(INITIAL_INPUT, '1', '2', '3', '4', '5', '6', '7', '8')
  expect(ids(input)).toEqual(['1', '2', '3', '4', '5', '6', '7'])
})

describe('이미 넣은 장소 (IN-6, G10)', () => {
  test('같은 장소를 두 번 넣지 않는다', () => {
    expect(ids(add(INITIAL_INPUT, '1', '1'))).toEqual(['1'])
  })

  test.each(['origin', 'destination'] as const)('%s로 고른 장소는 넣을 수 없다', (kind) => {
    const input = putPlace(INITIAL_INPUT, { kind }, ref('1'))
    expect(takenPlaceIds(input, { kind: 'add' })).toContain('1')
    expect(ids(add(input, '1'))).toEqual([])
  })

  test.each(['origin', 'destination'] as const)('먼저 넣은 장소는 %s로 고를 수 없다', (kind) => {
    const input = add(INITIAL_INPUT, '1')
    expect(takenPlaceIds(input, { kind })).toEqual(new Set(['1']))
    expect(putPlace(input, { kind }, ref('1'))).toBe(input)
  })

  test('출발지와 목적지는 서로 같아도 된다', () => {
    const input = putPlace(INITIAL_INPUT, { kind: 'origin' }, ref('1'))
    expect(putPlace(input, { kind: 'destination' }, ref('1')).destination).toEqual(ref('1'))
  })

  test('기본 출발지인 서울역도 카카오에서 찾아 넣을 수 없다 (G1)', () => {
    expect(SEOUL_STATION_PLACE_ID).not.toBeNull()
    expect(ids(add(INITIAL_INPUT, SEOUL_STATION_PLACE_ID!))).toEqual([])
    const moved = putPlace(INITIAL_INPUT, { kind: 'origin' }, ref('1'))
    expect(ids(add(moved, SEOUL_STATION_PLACE_ID!))).toEqual([SEOUL_STATION_PLACE_ID])
  })
})

describe('다시 찾기 (IN-19)', () => {
  const settings = { stayMinutes: 90, pin: 'last', hardByTransit: true } as const
  const input = updateEntry(add(INITIAL_INPUT, '1', '2'), '1', settings)

  test('그 줄의 장소만 바꾸고 자리와 설정은 지킨다', () => {
    const next = putPlace(input, { kind: 'replace', placeId: '1' }, ref('9'))
    expect(next.entries).toEqual([{ ...settings, ref: ref('9') }, input.entries[1]])
  })

  test('같은 장소를 새 검색어로 다시 고를 수 있다', () => {
    const again = { ...ref('1'), query: '새 검색어' }
    const next = putPlace(input, { kind: 'replace', placeId: '1' }, again)
    expect(next.entries[0].ref).toEqual(again)
  })

  test('다른 줄에 있는 장소로는 바꿀 수 없다', () => {
    expect(putPlace(input, { kind: 'replace', placeId: '1' }, ref('2'))).toBe(input)
  })
})

test('고정을 바꾸면 같은 자리에 있던 고정만 풀린다 (IN-15, IN-16)', () => {
  const base = { stayMinutes: 60, hardByTransit: false }
  let input = add(INITIAL_INPUT, '1', '2', '3')
  input = updateEntry(input, '1', { ...base, pin: 'first' })
  input = updateEntry(input, '2', { ...base, pin: 'last' })
  input = updateEntry(input, '3', { ...base, pin: 'last' })
  expect(input.entries.map((e) => e.pin)).toEqual(['first', 'none', 'last'])
})

test('지우면 그 장소만 빠진다', () => {
  expect(ids(removeEntry(add(INITIAL_INPUT, '1', '2'), '1'))).toEqual(['2'])
})
