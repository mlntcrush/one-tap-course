import { describe, expect, test } from 'vitest'
import { chooseOrders } from './optimize'
import { buildSchedule } from './schedule'
import type { CourseRequest, LatLng, PinMode, RequestPlace, VisitOrder } from './types'

const KM_PER_LAT_DEGREE = (6371 * Math.PI) / 180
const north = (km: number): LatLng => ({ lat: 37 + km / KM_PER_LAT_DEGREE, lng: 127 })
const visit = (point: LatLng, pin: PinMode = 'none'): RequestPlace => ({
  ...point,
  stayMinutes: 60,
  pin,
  hardByTransit: false,
})
const totals = (request: CourseRequest, order: VisitOrder) => {
  const { moveMinutes, walkMinutes } = buildSchedule(request, order)
  return { moveMinutes, walkMinutes }
}

/** optimize.ts와 따로 만든 순서 목록. 결과가 정말 가장 짧은지 견주는 데 쓴다. */
const permutations = (items: number[]): number[][] =>
  items.length === 0
    ? [[]]
    : items.flatMap((x) => permutations(items.filter((y) => y !== x)).map((rest) => [x, ...rest]))

const HOME: LatLng = { lat: 37.55, lng: 126.97 }
const SEVEN: LatLng[] = [
  { lat: 37.58, lng: 126.977 },
  { lat: 37.51, lng: 127.06 },
  { lat: 37.556, lng: 126.924 },
  { lat: 37.544, lng: 127.037 },
  { lat: 37.524, lng: 126.98 },
  { lat: 37.574, lng: 126.989 },
  { lat: 37.528, lng: 126.933 },
]
const loop = (places: RequestPlace[]): CourseRequest => ({
  origin: HOME,
  destination: HOME,
  departAt: 600,
  places,
})

describe('동점', () => {
  test('출발지와 목적지가 같으면 거꾸로 돌아도 동점이지만, 늘 먼저 넣은 장소로 시작하는 쪽을 고른다', () => {
    const request = loop(SEVEN.slice(0, 4).map((p) => visit(p)))
    const { fast } = chooseOrders(request)
    const reversed = [...fast].reverse()
    expect(totals(request, reversed)).toEqual(totals(request, fast))
    expect(fast[0]).toBeLessThan(reversed[0])
    for (let i = 0; i < 20; i++) expect(chooseOrders(request).fast).toEqual(fast)
  })

  test('이동시간과 도보 시간이 모두 같으면 넣은 순서 그대로다', () => {
    const request = loop([visit(SEVEN[0]), visit(SEVEN[0]), visit(SEVEN[0])])
    expect(chooseOrders(request)).toEqual({ fast: [0, 1, 2], lessWalk: null })
  })

  test('빠른 코스: 이동시간이 같으면 넣은 순서보다 도보 시간을 먼저 본다', () => {
    const request: CourseRequest = {
      origin: north(0),
      destination: north(3.96),
      departAt: 600,
      places: [visit(north(0.95)), visit(north(1.96))],
    }
    expect(totals(request, [0, 1])).toEqual({ moveMinutes: 48, walkMinutes: 31 })
    expect(totals(request, [1, 0])).toEqual({ moveMinutes: 48, walkMinutes: 18 })
    expect(chooseOrders(request)).toEqual({ fast: [1, 0], lessWalk: null })
  })

  test('덜 걷는 코스: 도보 시간이 같으면 넣은 순서보다 이동시간을 먼저 본다', () => {
    const request: CourseRequest = {
      origin: north(0),
      destination: north(6),
      departAt: 600,
      places: [visit(north(4)), visit(north(2))],
    }
    const inputOrder = totals(request, [0, 1])
    const faster = totals(request, [1, 0])
    expect(inputOrder.walkMinutes).toBe(faster.walkMinutes)
    expect(inputOrder.moveMinutes - faster.moveMinutes).toBeGreaterThan(0)
    expect(inputOrder.moveMinutes - faster.moveMinutes).toBeLessThanOrEqual(20)
    expect(chooseOrders(request)).toEqual({ fast: [1, 0], lessWalk: null })
  })
})

describe('덜 걷는 코스', () => {
  // 한 줄 위에 출발지(0km), 가까운 곳(0.7km), 먼 곳(x km), 목적지(x + 2km)를 둔다.
  // 가까운 곳부터 가면 빠르지만 14분을 걷고, 먼 곳부터 가면 느리지만 구간마다 6분만 걷는다.
  const NEAR_FIRST = [0, 1]
  const FAR_FIRST = [1, 0]
  const line = (x: number): CourseRequest => ({
    origin: north(0),
    destination: north(x + 2),
    departAt: 600,
    places: [visit(north(0.7)), visit(north(x))],
  })
  const compare = (request: CourseRequest) => {
    const near = totals(request, NEAR_FIRST)
    const far = totals(request, FAR_FIRST)
    return { extra: far.moveMinutes - near.moveMinutes, savedWalk: near.walkMinutes - far.walkMinutes }
  }

  test('20분 느린 순서는 고른다', () => {
    const request = line(4.2)
    expect(compare(request)).toEqual({ extra: 20, savedWalk: 8 })
    expect(chooseOrders(request)).toEqual({ fast: NEAR_FIRST, lessWalk: FAR_FIRST })
  })

  test('21분 느린 순서뿐이면 고르지 않는다. 두 코스가 같으므로 빠른 코스만 남는다', () => {
    const request = line(4.32)
    expect(compare(request)).toEqual({ extra: 21, savedWalk: 8 })
    expect(chooseOrders(request)).toEqual({ fast: NEAR_FIRST, lessWalk: null })
  })
})

describe('장소 수와 고정', () => {
  test('1곳', () => {
    for (const pin of ['none', 'first', 'last'] as const) {
      expect(chooseOrders(loop([visit(SEVEN[0], pin)]))).toEqual({ fast: [0], lessWalk: null })
    }
  })

  test('7곳을 1초 안에 계산하고, 5,040가지 중 이동시간이 가장 짧다', () => {
    const request = loop(SEVEN.map((p) => visit(p)))
    const startedAt = performance.now()
    const { fast, lessWalk } = chooseOrders(request)
    expect(performance.now() - startedAt).toBeLessThan(1000)

    const all = permutations([0, 1, 2, 3, 4, 5, 6]).map((order) => totals(request, order))
    expect(all).toHaveLength(5040)
    const best = Math.min(...all.map((t) => t.moveMinutes))
    expect(totals(request, fast).moveMinutes).toBe(best)
    const leastWalk = Math.min(
      ...all.filter((t) => t.moveMinutes <= best + 20).map((t) => t.walkMinutes),
    )
    expect(totals(request, lessWalk ?? fast).walkMinutes).toBe(leastWalk)
  })

  test('처음과 마지막을 모두 고정하면 그 자리를 지키고, 나머지만 바꾼다', () => {
    const places = SEVEN.map((p) => visit(p))
    places[3].pin = 'first'
    places[0].pin = 'last'
    const request = loop(places)
    const { fast, lessWalk } = chooseOrders(request)
    for (const order of [fast, lessWalk ?? fast]) {
      expect(order[0]).toBe(3)
      expect(order[6]).toBe(0)
      expect([...order].sort()).toEqual([0, 1, 2, 3, 4, 5, 6])
    }
    const best = Math.min(
      ...permutations([1, 2, 4, 5, 6]).map((mid) => totals(request, [3, ...mid, 0]).moveMinutes),
    )
    expect(totals(request, fast).moveMinutes).toBe(best)
  })

  test('같은 자리에 두 곳을 고정하면 오류를 낸다', () => {
    const twoFirst = loop([visit(SEVEN[0], 'first'), visit(SEVEN[1], 'first')])
    const twoLast = loop([visit(SEVEN[0], 'last'), visit(SEVEN[1], 'last')])
    expect(() => chooseOrders(twoFirst)).toThrow()
    expect(() => chooseOrders(twoLast)).toThrow()
  })
})
