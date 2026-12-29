import { describe, expect, test } from 'vitest'
import { exampleTrip } from './example-trip'
import { extraTimeText, movableRange, moveVisit } from './reorder'
import { courseOf, planCourses } from './trip'
import type { PinMode } from './types'

const withPins = (...pins: PinMode[]) => pins.map((pin) => ({ pin }))

describe('옮길 수 있는 자리', () => {
  test.each([
    [withPins('none', 'none', 'none'), { start: 0, end: 3 }],
    [withPins('first', 'none', 'last'), { start: 1, end: 2 }],
    [withPins('first', 'last'), { start: 1, end: 1 }],
    [withPins('last'), { start: 0, end: 0 }],
  ])('%j', (places, range) => expect(movableRange(places)).toEqual(range))
})

describe('옮기기', () => {
  const free = withPins('none', 'none', 'none', 'none')
  const pinned = withPins('last', 'none', 'none', 'first') // 순서는 [3, 1, 2, 0]

  test('그 자리의 장소를 빼서 새 자리에 넣는다', () => {
    expect(moveVisit(free, [0, 1, 2, 3], 2, 0)).toEqual([2, 0, 1, 3])
    expect(moveVisit(free, [0, 1, 2, 3], 0, 3)).toEqual([1, 2, 3, 0])
    expect(moveVisit(free, [0, 1, 2, 3], 1, 1)).toEqual([0, 1, 2, 3])
  })

  test('고정한 장소는 움직이지 않고, 그 자리에 다른 장소를 놓지도 않는다', () => {
    expect(moveVisit(pinned, [3, 1, 2, 0], 0, 2)).toEqual([3, 1, 2, 0])
    expect(moveVisit(pinned, [3, 1, 2, 0], 3, 1)).toEqual([3, 1, 2, 0])
    expect(moveVisit(pinned, [3, 1, 2, 0], 2, 0)).toEqual([3, 2, 1, 0])
    expect(moveVisit(pinned, [3, 1, 2, 0], 1, 3)).toEqual([3, 2, 1, 0])
  })
})

test('PRD 6.5절: 북촌한옥마을을 맨 앞으로 옮기면 2분 더 걸린다', () => {
  const trip = exampleTrip()
  const [fast] = planCourses(trip)
  const mine = courseOf(trip, 'mine', moveVisit(trip.places, fast.schedule.order, 1, 0))
  expect(mine.stops[1].place.name).toBe('북촌한옥마을')
  expect(extraTimeText(mine, fast)).toBe('빠른 코스보다 2분 더 걸려요')
  expect(extraTimeText(fast, fast)).toBe('빠른 코스와 이동시간이 같아요')
})
