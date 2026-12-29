import { planCourses, type Course, type CourseKind, type Trip } from './trip'
import type { LatLng } from './types'

/** 다녀온 곳을 빼고 현재 위치와 지금 시각에서 출발한다. 목적지와 "마지막" 고정은 지킨다. PRD RE-4. */
export function replanTrip(trip: Trip, visitedIds: string[], here: LatLng, departAt: number): Trip {
  return {
    // 장소 ID가 없으면 현재 위치로 다룬다. 카카오맵 주소에도 이 좌표는 쓰지 않는다. PRD RE-10.
    origin: { placeId: null, name: '현재 위치', address: '', lat: here.lat, lng: here.lng },
    destination: trip.destination,
    departAt,
    places: trip.places
      .filter((place) => !(place.placeId && visitedIds.includes(place.placeId)))
      .map((place) => (place.pin === 'first' ? { ...place, pin: 'none' } : place)),
  }
}

/** 확정한 코스의 종류를 따라 하나만 고른다. "내 순서"였으면 빠른 코스다. PRD RE-1. */
export function replanCourse(trip: Trip, confirmedKind: CourseKind): Course {
  const courses = planCourses(trip)
  return courses.find((course) => course.kind === confirmedKind) ?? courses[0]
}
