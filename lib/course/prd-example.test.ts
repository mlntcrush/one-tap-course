import { describe, expect, test } from 'vitest'
import { chooseOrders } from './optimize'
import { buildSchedule } from './schedule'
import type { CourseRequest, Schedule } from './types'

// PRD 6.5절의 예시. 좌표는 docs/development-plan.md 1단계에 있는 값이다.
const SEOUL_STATION = { lat: 37.5547, lng: 126.9707 }
const PLACE = { hardByTransit: false, pin: 'none' } as const

const request: CourseRequest = {
  origin: SEOUL_STATION,
  destination: SEOUL_STATION,
  departAt: 13 * 60,
  places: [
    { ...PLACE, lat: 37.5796, lng: 126.977, stayMinutes: 60 },
    { ...PLACE, lat: 37.5743, lng: 126.9896, stayMinutes: 90 },
    { ...PLACE, lat: 37.5826, lng: 126.983, stayMinutes: 60 },
    { ...PLACE, lat: 37.5512, lng: 126.9882, stayMinutes: 60, pin: 'last' },
  ],
}
const [GYEONGBOKGUNG, IKSEONDONG, BUKCHON, NAMSAN] = [0, 1, 2, 3]

const clock = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
const totals = (s: Schedule) => ({
  move: s.moveMinutes,
  walk: s.walkMinutes,
  arrive: clock(s.arriveAt),
})
const arrivals = (s: Schedule) => s.stops.map((stop) => clock(stop.arriveAt))

describe('PRD 6.5절의 예시', () => {
  const orders = chooseOrders(request)

  test('빠른 코스: 이동 77분, 도보 36분, 18:47 도착', () => {
    expect(orders.fast).toEqual([GYEONGBOKGUNG, BUKCHON, IKSEONDONG, NAMSAN])
    const s = buildSchedule(request, orders.fast)
    expect(totals(s)).toEqual({ move: 77, walk: 36, arrive: '18:47' })
    expect(arrivals(s)).toEqual(['13:00', '13:19', '14:31', '15:44', '17:32', '18:47'])
    expect(s.stayMinutes).toBe(270)
  })

  test('덜 걷는 코스: 이동 82분, 도보 30분, 18:52 도착', () => {
    expect(orders.lessWalk).toEqual([GYEONGBOKGUNG, IKSEONDONG, BUKCHON, NAMSAN])
    const s = buildSchedule(request, orders.lessWalk!)
    expect(totals(s)).toEqual({ move: 82, walk: 30, arrive: '18:52' })
    expect(arrivals(s)).toEqual(['13:00', '13:19', '14:33', '16:16', '17:37', '18:52'])
  })

  test('내 순서: 이동 79분, 도보 36분, 18:49 도착. 빠른 코스보다 2분 더 걸린다', () => {
    const mine = buildSchedule(request, [BUKCHON, GYEONGBOKGUNG, IKSEONDONG, NAMSAN])
    expect(totals(mine)).toEqual({ move: 79, walk: 36, arrive: '18:49' })
    expect(arrivals(mine)).toEqual(['13:00', '13:20', '14:32', '15:46', '17:34', '18:49'])
    expect(mine.moveMinutes - buildSchedule(request, orders.fast).moveMinutes).toBe(2)
  })

  test('덜 걷는 코스와 동점인 순서가 있으면 먼저 넣은 경복궁으로 시작한다', () => {
    const tied = buildSchedule(request, [BUKCHON, IKSEONDONG, GYEONGBOKGUNG, NAMSAN])
    expect(totals(tied)).toMatchObject({ move: 82, walk: 30 })
    expect(orders.lessWalk![0]).toBe(GYEONGBOKGUNG)
  })
})
