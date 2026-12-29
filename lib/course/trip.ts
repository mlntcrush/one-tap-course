import { chooseOrders } from './optimize'
import { buildSchedule } from './schedule'
import type { CourseRequest, PinMode, RequestPlace, ResolvedPlace, Schedule, VisitOrder } from './types'

export type TripPlace = ResolvedPlace & RequestPlace

/** 계산에 넣는 값에 화면에 보여줄 이름을 더한 것. 카카오 정보가 들어 있어 저장하지 않는다. */
export type Trip = Omit<CourseRequest, 'origin' | 'destination' | 'places'> & {
  origin: ResolvedPlace
  destination: ResolvedPlace
  places: TripPlace[]
}

export type CourseKind = 'fast' | 'less-walk' | 'mine'

export const COURSE_LABEL: Record<CourseKind, string> = {
  fast: '빠른 코스',
  'less-walk': '덜 걷는 코스',
  mine: '내 순서',
}

export type CourseStop = {
  kind: 'origin' | 'place' | 'end'
  /** 지도와 시간표의 표시: S, E, 방문 번호 */
  mark: string
  place: ResolvedPlace
  pin: PinMode
  arriveAt: number
  leaveAt: number
}

export type Course = {
  kind: CourseKind
  stops: CourseStop[]
  schedule: Schedule
}

/** 출발지와 목적지가 같은 장소인지. 장소 ID가 없으면(현재 위치) 다른 곳으로 본다. */
export function isRoundTrip({ origin, destination }: Pick<Trip, 'origin' | 'destination'>): boolean {
  return origin.placeId !== null && origin.placeId === destination.placeId
}

export function courseOf(trip: Trip, kind: CourseKind, order: VisitOrder): Course {
  const schedule = buildSchedule(trip, order)
  const points: Omit<CourseStop, 'arriveAt' | 'leaveAt'>[] = [
    { kind: 'origin', mark: 'S', place: trip.origin, pin: 'none' },
    ...order.map((index, i) => ({
      kind: 'place' as const,
      mark: String(i + 1),
      place: trip.places[index],
      pin: trip.places[index].pin,
    })),
    { kind: 'end', mark: isRoundTrip(trip) ? 'S' : 'E', place: trip.destination, pin: 'none' },
  ]
  return { kind, schedule, stops: points.map((point, i) => ({ ...point, ...schedule.stops[i] })) }
}

/** 추천하는 코스. 두 코스가 같으면 빠른 코스만 있다. PRD RS-2. */
export function planCourses(trip: Trip): Course[] {
  const { fast, lessWalk } = chooseOrders(trip)
  return [
    courseOf(trip, 'fast', fast),
    ...(lessWalk ? [courseOf(trip, 'less-walk', lessWalk)] : []),
  ]
}
