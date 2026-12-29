import { describe, expect, test } from 'vitest'
import { buildSchedule } from './schedule'
import type { CourseRequest, RequestPlace } from './types'

const HOME = { lat: 37, lng: 127 }
const FAR = { lat: 37.1, lng: 127 } // 약 11km
const NEAR = { lat: 37.005, lng: 127 } // 약 0.6km

const at = (hour: number, minute: number) => hour * 60 + minute
const visit = (point: { lat: number; lng: number }, rest: Partial<RequestPlace> = {}): RequestPlace => ({
  ...point,
  stayMinutes: 60,
  pin: 'none',
  hardByTransit: false,
  ...rest,
})
const trip = (departAt: number, place: RequestPlace): CourseRequest => ({
  origin: HOME,
  destination: HOME,
  departAt,
  places: [place],
})
const firstLeg = (departAt: number, place: RequestPlace) =>
  buildSchedule(trip(departAt, place), [0]).legs[0]

describe('막차 확인', () => {
  test.each([
    ['22:59', at(22, 59), false],
    ['23:00', at(23, 0), true],
    ['04:59', at(4, 59), true],
    ['05:00', at(5, 0), false],
    ['다음 날 00:30', 1470, true],
    ['다음 날 05:00', 1440 + at(5, 0), false],
  ])('%s에 떠나는 대중교통 구간: %s분, %s', (_label, departAt, expected) => {
    const leg = firstLeg(departAt, visit(FAR))
    expect(leg.mode).toBe('transit')
    expect(leg.checkLastTrain).toBe(expected)
  })

  test('도보와 택시 구간에는 없다', () => {
    const walk = firstLeg(at(23, 30), visit(NEAR))
    const taxi = firstLeg(at(23, 30), visit(FAR, { hardByTransit: true }))
    expect([walk.mode, walk.checkLastTrain]).toEqual(['walk', false])
    expect([taxi.mode, taxi.checkLastTrain]).toEqual(['taxi', false])
  })

  test('코스를 시작한 시각이 아니라 그 구간을 떠나는 시각으로 가린다', () => {
    const s = buildSchedule(trip(at(22, 0), visit(FAR)), [0])
    expect(s.stops[1].leaveAt).toBeGreaterThanOrEqual(at(23, 0))
    expect(s.legs.map((l) => l.checkLastTrain)).toEqual([false, true])
  })
})

test('자정을 넘으면 시각이 1,440분을 넘어 이어진다', () => {
  // 11.12km: 10 + 11.12 * 1.3 / 25 * 60 = 44.7분
  const s = buildSchedule(trip(at(23, 0), visit(FAR, { stayMinutes: 90 })), [0])
  expect(s.stops).toEqual([
    { arriveAt: 1380, leaveAt: 1380 },
    { arriveAt: 1425, leaveAt: 1515 },
    { arriveAt: 1560, leaveAt: 1560 },
  ])
  expect(s.arriveAt).toBe(1560)
})

test('총합은 구간과 머무는 시간을 더한 값이고, 출발지와 목적지가 달라도 된다', () => {
  const request: CourseRequest = {
    origin: HOME,
    destination: FAR,
    departAt: at(9, 0),
    places: [visit(FAR, { stayMinutes: 30 }), visit(NEAR, { stayMinutes: 120 })],
  }
  const s = buildSchedule(request, [1, 0])
  expect(s.order).toEqual([1, 0])
  expect(s.legs.map((l) => l.mode)).toEqual(['walk', 'transit', 'walk'])
  expect(s.legs[2].minutes).toBe(0)
  expect(s.moveMinutes).toBe(s.legs[0].minutes + s.legs[1].minutes)
  expect(s.walkMinutes).toBe(s.legs[0].minutes + 6)
  expect(s.stayMinutes).toBe(150)
  expect(s.arriveAt).toBe(at(9, 0) + s.moveMinutes + 150)
})
