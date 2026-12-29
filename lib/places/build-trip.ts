import type { Trip, TripPlace } from '../course/trip'
import type { CourseInput } from '../course/types'
import { placeOf, type PlaceStatuses } from './resolve'

export const minuteOfDay = (date: Date) => date.getHours() * 60 + date.getMinutes()

/** 넣은 내용과 찾은 장소를 합친다. 확인되지 않은 장소가 있으면 null이다. `now`는 "지금"일 때 쓴다. */
export function buildTrip(input: CourseInput, places: PlaceStatuses, now: number): Trip | null {
  const origin = placeOf(input.origin, places)
  const destination =
    input.destination.kind === 'same-as-origin' ? origin : placeOf(input.destination, places)
  const visits = input.entries.flatMap(({ ref, ...settings }): TripPlace[] => {
    const place = placeOf(ref, places)
    return place ? [{ ...place, ...settings }] : []
  })
  if (!origin || !destination || visits.length < input.entries.length) return null

  return {
    origin,
    destination,
    departAt: input.departure.mode === 'set' ? input.departure.minuteOfDay : now,
    places: visits,
  }
}
