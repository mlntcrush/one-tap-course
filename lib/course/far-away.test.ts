import { expect, test } from 'vitest'
import { findFarAway } from './far-away'
import { EARTH_RADIUS_KM } from './rules'

const SEOUL = { lat: 37.5, lng: 127 }
/** 같은 경도에서 위도만 옮기면 직선거리가 정확히 정해진다. */
const northOf = (from: { lat: number; lng: number }, km: number) => ({
  lat: from.lat + (km / EARTH_RADIUS_KM) * (180 / Math.PI),
  lng: from.lng,
})

test('장소가 없거나 하나뿐이면 표시하지 않는다', () => {
  expect(findFarAway([])).toEqual([])
  expect(findFarAway([SEOUL])).toEqual([false])
})

test('다른 모든 장소와 100km 넘게 떨어진 곳만 표시한다', () => {
  expect(findFarAway([SEOUL, northOf(SEOUL, 5), northOf(SEOUL, 400)])).toEqual([false, false, true])
})

test('100km가 경계다', () => {
  expect(findFarAway([SEOUL, northOf(SEOUL, 99.99)])).toEqual([false, false])
  expect(findFarAway([SEOUL, northOf(SEOUL, 100.01)])).toEqual([true, true])
})

test('한 곳이라도 가까우면 표시하지 않는다', () => {
  const chain = [SEOUL, northOf(SEOUL, 90), northOf(SEOUL, 180)]
  expect(findFarAway(chain)).toEqual([false, false, false])
})
