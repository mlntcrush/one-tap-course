import { describe, expect, test } from 'vitest'
import { exampleTrip, HONGIK_STATION } from './example-trip'
import { clockTime, dayLabel } from './format'
import { replanCourse, replanTrip } from './replan'
import { planCourses, type Course } from './trip'

const names = (course: Course) => course.stops.map((s) => s.place.name)
const at = (hour: number, minute: number) => hour * 60 + minute
const BUKCHON = { lat: 37.5826, lng: 126.983 }

test('화면기획서 7절의 예시: 두 곳을 다녀온 뒤 15:40에 북촌한옥마을에서 다시 짠다', () => {
  const trip = replanTrip(exampleTrip(), ['gyeongbokgung', 'bukchon'], BUKCHON, at(15, 40))
  const course = replanCourse(trip, 'fast')
  expect(names(course)).toEqual(['현재 위치', '익선동', '남산서울타워', '서울역'])
  expect(course.stops.map((s) => s.mark)).toEqual(['S', '1', '2', 'E'])
  expect(course.stops.map((s) => clockTime(s.arriveAt))).toEqual(['15:40', '15:53', '17:41', '18:56'])
  expect(course.schedule).toMatchObject({ moveMinutes: 46, walkMinutes: 18, stayMinutes: 150 })
})

test('"처음" 고정은 풀고, "마지막" 고정과 목적지는 지킨다', () => {
  const trip = exampleTrip({ destination: HONGIK_STATION })
  trip.places[1].pin = 'first' // 익선동
  const again = replanTrip(trip, [], BUKCHON, at(10, 0))
  expect(again.places.map((p) => p.pin)).toEqual(['none', 'none', 'none', 'last'])
  const course = replanCourse(again, 'fast')
  expect(names(course).slice(-2)).toEqual(['남산서울타워', '홍대입구역'])
  expect(names(course)[1]).toBe('북촌한옥마을') // 고정이 풀려 가까운 곳부터 간다
  expect(trip.places[1].pin).toBe('first') // 확정한 코스는 그대로다
})

test('한 곳만 남아도 짠다', () => {
  const trip = replanTrip(exampleTrip(), ['gyeongbokgung', 'bukchon', 'ikseondong'], BUKCHON, at(18, 0))
  expect(names(replanCourse(trip, 'less-walk'))).toEqual(['현재 위치', '남산서울타워', '서울역'])
})

describe('확정한 코스의 종류를 따라 하나만 고른다', () => {
  // 출발지를 그대로 현재 위치로 쓰면 6.5절처럼 두 코스가 다르다
  const original = exampleTrip()
  const trip = replanTrip(original, [], original.origin, original.departAt)
  const [fast, lessWalk] = planCourses(original).map((c) => c.schedule.order)
  test.each([
    ['fast', fast],
    ['less-walk', lessWalk],
    ['mine', fast],
  ] as const)('%s', (kind, order) => expect(replanCourse(trip, kind).schedule.order).toEqual(order))
})

test('자정을 넘긴 뒤 다시 짜면 그때의 시각에서 출발하고 "다음 날"이 붙지 않는다', () => {
  const trip = replanTrip(exampleTrip({ departAt: at(20, 0) }), ['gyeongbokgung'], BUKCHON, at(0, 30))
  const { stops } = replanCourse(trip, 'fast')
  expect([clockTime(stops[0].leaveAt), dayLabel(stops[0].leaveAt)]).toEqual(['00:30', null])
})
