import { expect, test } from 'vitest'
import { INITIAL_INPUT, putPlace } from './edit-input'
import { fakePlace } from './fake-search'
import { findPlanBlocker } from './plan-blocker'
import type { PlaceStatus } from './resolve'

const ref = (placeId: string) => ({ kind: 'kakao', placeId, query: placeId }) as const
const input = putPlace(putPlace(INITIAL_INPUT, { kind: 'add' }, ref('1')), { kind: 'origin' }, ref('2'))
const found = (id: string): PlaceStatus => ({ status: 'found', place: fakePlace(id) })

test('장소가 없으면 짤 수 없다 (IN-8)', () => {
  expect(findPlanBlocker(INITIAL_INPUT, {})).toBe('no-places')
  // 출발지만 바꾼 것으로는 부족하다
  expect(findPlanBlocker({ ...input, entries: [] }, { 2: found('2') })).toBe('no-places')
})

test('모두 확인되면 짤 수 있다', () => {
  expect(findPlanBlocker(input, { 1: found('1'), 2: found('2') })).toBeNull()
})

test.each(['checking', 'unavailable', 'missing'] as const)('%s인 곳이 있으면 짤 수 없다', (status) => {
  expect(findPlanBlocker(input, { 1: { status }, 2: found('2') })).toBe(status)
  // 가고 싶은 곳만이 아니라 출발지도 본다
  expect(findPlanBlocker(input, { 1: found('1'), 2: { status } })).toBe(status)
})

test('상태를 모르는 장소는 확인 중으로 본다', () => {
  expect(findPlanBlocker(input, { 1: found('1') })).toBe('checking')
})

test('지운 장소의 상태는 보지 않는다', () => {
  expect(findPlanBlocker(input, { 1: found('1'), 2: found('2'), 3: { status: 'missing' } })).toBeNull()
})
