import { expect, test } from 'vitest'
import { exampleTrip, HONGIK_STATION, SEOUL_STATION } from './example-trip'
import { clockTime } from './format'
import { isRoundTrip, planCourses, type Course } from './trip'

const names = (course: Course) => course.stops.map((s) => s.place.name)
const marks = (course: Course) => course.stops.map((s) => s.mark)

test('PRD 6.5절의 두 코스를 이름과 시각까지 만든다', () => {
  const [fast, lessWalk] = planCourses(exampleTrip())
  expect(fast.kind).toBe('fast')
  expect(names(fast)).toEqual(['서울역', '경복궁', '북촌한옥마을', '익선동', '남산서울타워', '서울역'])
  expect(clockTime(fast.schedule.arriveAt)).toBe('18:47')
  expect(fast.stops[4].pin).toBe('last')
  expect(lessWalk.kind).toBe('less-walk')
  expect(names(lessWalk)).toEqual(['서울역', '경복궁', '익선동', '북촌한옥마을', '남산서울타워', '서울역'])
  expect(clockTime(lessWalk.schedule.arriveAt)).toBe('18:52')
})

test('두 코스가 같으면 빠른 코스만 있다', () => {
  const trip = exampleTrip()
  expect(planCourses({ ...trip, places: trip.places.slice(0, 1) }).map((c) => c.kind)).toEqual(['fast'])
})

test('출발지와 목적지가 같으면 둘 다 S, 다르면 S와 E다', () => {
  expect(marks(planCourses(exampleTrip())[0])).toEqual(['S', '1', '2', '3', '4', 'S'])
  expect(marks(planCourses(exampleTrip({ destination: HONGIK_STATION }))[0]).at(-1)).toBe('E')
})

test('장소 ID가 없는 출발지는 목적지와 좌표가 같아도 다른 곳으로 본다', () => {
  const here = { ...SEOUL_STATION, placeId: null }
  expect(isRoundTrip({ origin: here, destination: here })).toBe(false)
})
