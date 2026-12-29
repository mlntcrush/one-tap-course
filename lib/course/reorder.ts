import { formatDuration } from './format'
import type { Course } from './trip'
import type { PinMode, VisitOrder } from './types'

type Pinned = { pin: PinMode }

/** 방문 순서에서 옮길 수 있는 자리. `end`는 들어가지 않는다. 고정한 곳은 늘 맨 앞과 맨 뒤에 있다. */
export function movableRange(places: Pinned[]): { start: number; end: number } {
  const has = (pin: PinMode) => places.some((place) => place.pin === pin)
  return { start: has('first') ? 1 : 0, end: places.length - (has('last') ? 1 : 0) }
}

/** `from`번째 장소를 `to`번째로 옮긴다. 고정한 자리는 건드리지 않는다. PRD OR-3. */
export function moveVisit(places: Pinned[], order: VisitOrder, from: number, to: number): VisitOrder {
  const { start, end } = movableRange(places)
  if (from < start || from >= end) return order
  const next = order.filter((_, i) => i !== from)
  next.splice(Math.min(Math.max(to, start), end - 1), 0, order[from])
  return next
}

export const isSameOrder = (a: VisitOrder, b: VisitOrder) => a.every((visit, i) => visit === b[i])

/** 빠른 코스와의 차이. 빠른 코스가 가장 짧으므로 더 빠를 수는 없다. PRD OR-4. */
export function extraTimeText(course: Course, fast: Course): string {
  const extra = course.schedule.moveMinutes - fast.schedule.moveMinutes
  return extra === 0
    ? '빠른 코스와 이동시간이 같아요'
    : `빠른 코스보다 ${formatDuration(extra)} 더 걸려요`
}
