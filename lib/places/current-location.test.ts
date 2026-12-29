import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { findCurrentLocation, LOCATION_GIVE_UP_MS } from './current-location'

type Geo = Pick<Geolocation, 'getCurrentPosition'>
const position = { coords: { latitude: 37.5, longitude: 127 } } as GeolocationPosition

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

test('허용하면 좌표만 돌려준다', async () => {
  const geo: Geo = { getCurrentPosition: (ok) => ok(position) }
  expect(await findCurrentLocation(geo)).toEqual({ lat: 37.5, lng: 127 })
})

test('거부하거나 찾지 못하면 null이다', async () => {
  const geo: Geo = { getCurrentPosition: (_ok, fail) => fail?.({ code: 1 } as GeolocationPositionError) }
  expect(await findCurrentLocation(geo)).toBeNull()
})

test('끝내 답이 없어도 null로 끝난다', async () => {
  const waiting = findCurrentLocation({ getCurrentPosition: () => {} })
  await vi.advanceTimersByTimeAsync(LOCATION_GIVE_UP_MS)
  expect(await waiting).toBeNull()
})

test('위치 기능이 없거나 부르면 오류가 나는 브라우저에서도 null이다', async () => {
  const broken: Geo = {
    getCurrentPosition: () => {
      throw new Error('막힘')
    },
  }
  expect(await findCurrentLocation(undefined)).toBeNull()
  expect(await findCurrentLocation(broken)).toBeNull()
})
