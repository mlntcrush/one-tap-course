import { FAR_AWAY_STRAIGHT_KM } from './rules'
import { straightDistanceKm } from './travel-time'
import type { LatLng } from './types'

/** 가고 싶은 곳마다 멀리 있는 곳인지 알려 준다. 출발지와 목적지는 비교하지 않는다. */
export function findFarAway(places: LatLng[]): boolean[] {
  return places.map((place, i) => {
    const others = places.filter((_, j) => j !== i)
    return (
      others.length > 0 &&
      others.every((other) => straightDistanceKm(place, other) > FAR_AWAY_STRAIGHT_KM)
    )
  })
}
