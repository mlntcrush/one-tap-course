import { describe, expect, test } from 'vitest'
import { straightDistanceKm, travelBetween } from './travel-time'

const KM_PER_LAT_DEGREE = (6371 * Math.PI) / 180
/** 기준점에서 정북쪽으로 km만큼 떨어진 곳 */
const north = (km: number, hardByTransit = false) => ({
  lat: 37 + km / KM_PER_LAT_DEGREE,
  lng: 127,
  hardByTransit,
})

test('직선거리', () => {
  expect(straightDistanceKm(north(0), north(3))).toBeCloseTo(3, 9)
  expect(straightDistanceKm(north(3), north(0))).toBe(straightDistanceKm(north(0), north(3)))
  // 적도에서 경도 1도는 위도 1도와 길이가 같고, 북위 60도에서는 거의 절반이다
  expect(straightDistanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(KM_PER_LAT_DEGREE, 6)
  expect(straightDistanceKm({ lat: 60, lng: 0 }, { lat: 60, lng: 1 })).toBeCloseTo(KM_PER_LAT_DEGREE / 2, 2)
})

describe('이동 수단과 시간', () => {
  test('1km 이하는 도보이고, 예상 시간 전체가 도보 시간이다', () => {
    // 0.8 * 1.3 / 4 * 60 = 15.6
    expect(travelBetween(north(0), north(0.8))).toEqual({ mode: 'walk', minutes: 16, walkMinutes: 16 })
  })

  test('1km 초과는 대중교통이고, 도보는 6분이다', () => {
    // 10 + 5 * 1.3 / 25 * 60 = 25.6
    expect(travelBetween(north(0), north(5))).toEqual({ mode: 'transit', minutes: 26, walkMinutes: 6 })
  })

  test('1km인지는 반올림하기 전의 거리로 가린다', () => {
    expect(travelBetween(north(0), north(0.9999)).mode).toBe('walk')
    expect(travelBetween(north(0), north(1.0001)).mode).toBe('transit')
  })

  test('같은 자리는 도보 0분이다', () => {
    expect(travelBetween(north(0), north(0))).toEqual({ mode: 'walk', minutes: 0, walkMinutes: 0 })
  })
})

describe('대중교통으로 가기 어려운 곳', () => {
  const taxi = { mode: 'taxi', minutes: 26, walkMinutes: 0 }

  test('1km 초과이면 출발 쪽만 표시해도 택시 권장이고, 시간은 대중교통과 같다', () => {
    expect(travelBetween(north(0, true), north(5))).toEqual(taxi)
    expect(travelBetween(north(0), north(5)).minutes).toBe(taxi.minutes)
  })

  test('1km 초과이면 도착 쪽만 표시해도 택시 권장이다', () => {
    expect(travelBetween(north(0), north(5, true))).toEqual(taxi)
  })

  test('1km 이하이면 표시해도 도보다', () => {
    expect(travelBetween(north(0, true), north(0.8, true)).mode).toBe('walk')
  })
})
