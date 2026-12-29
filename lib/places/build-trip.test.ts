import { expect, test } from 'vitest'
import type { CourseEntry, CourseInput } from '../course/types'
import { buildTrip, minuteOfDay } from './build-trip'
import { DEFAULT_ORIGIN } from './default-origin'
import { INITIAL_INPUT } from './edit-input'
import { fakePlace } from './fake-search'
import type { PlaceStatuses } from './resolve'

const kakao = (placeId: string) => ({ kind: 'kakao' as const, placeId, query: `검색어${placeId}` })
const entry = (placeId: string, over: Partial<CourseEntry> = {}): CourseEntry => ({
  ref: kakao(placeId),
  stayMinutes: 90,
  pin: 'none',
  hardByTransit: false,
  ...over,
})
const found = (...ids: string[]): PlaceStatuses =>
  Object.fromEntries(ids.map((id) => [id, { status: 'found', place: fakePlace(id) }]))
const input: CourseInput = {
  ...INITIAL_INPUT,
  entries: [entry('a', { pin: 'last' }), entry('b', { hardByTransit: true })],
}

test('넣은 순서대로 장소와 설정을 합치고, 목적지가 "출발지와 같음"이면 출발지를 쓴다', () => {
  const trip = buildTrip(input, found('a', 'b'), 600)
  expect(trip).toEqual({
    origin: DEFAULT_ORIGIN,
    destination: DEFAULT_ORIGIN,
    departAt: 600,
    places: [
      { ...fakePlace('a'), stayMinutes: 90, pin: 'last', hardByTransit: false },
      { ...fakePlace('b'), stayMinutes: 90, pin: 'none', hardByTransit: true },
    ],
  })
})

test('시각을 정해 두었으면 지금 시각 대신 그 시각을 쓴다', () => {
  const set: CourseInput = { ...input, departure: { mode: 'set', minuteOfDay: 780 } }
  expect(buildTrip(set, found('a', 'b'), 600)?.departAt).toBe(780)
})

test('확인되지 않은 장소가 하나라도 있으면 만들지 않는다', () => {
  expect(buildTrip(input, found('a'), 600)).toBeNull()
  expect(buildTrip({ ...input, origin: kakao('x') }, found('a', 'b'), 600)).toBeNull()
  expect(buildTrip({ ...input, destination: kakao('x') }, found('a', 'b'), 600)).toBeNull()
})

test('지금 시각은 그날 0시부터 센 분이다', () => {
  expect(minuteOfDay(new Date(2026, 11, 30, 13, 20, 59))).toBe(800)
  expect(minuteOfDay(new Date(2026, 11, 30, 0, 0))).toBe(0)
})
