import {
  DETOUR_FACTOR,
  EARTH_RADIUS_KM,
  TRANSIT_BASE_MINUTES,
  TRANSIT_KM_PER_HOUR,
  TRANSIT_WALK_MINUTES,
  WALK_KM_PER_HOUR,
  WALK_MAX_STRAIGHT_KM,
} from './rules'
import type { LatLng, Travel } from './types'

/** 출발지와 목적지에는 `hardByTransit`가 없다. */
export type TravelPoint = LatLng & { hardByTransit?: boolean }

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

export function straightDistanceKm(a: LatLng, b: LatLng): number {
  const halfLat = Math.sin(toRadians(b.lat - a.lat) / 2)
  const halfLng = Math.sin(toRadians(b.lng - a.lng) / 2)
  const h =
    halfLat ** 2 + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * halfLng ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h))
}

const minutesFor = (km: number, kmPerHour: number) => (km / kmPerHour) * 60

/** 두 곳 사이의 이동을 추정한다. 나중에 카카오 경로 조회로 바꿀 부분이다. */
export function travelBetween(from: TravelPoint, to: TravelPoint): Travel {
  const straightKm = straightDistanceKm(from, to)
  const travelKm = straightKm * DETOUR_FACTOR

  if (straightKm <= WALK_MAX_STRAIGHT_KM) {
    const minutes = Math.round(minutesFor(travelKm, WALK_KM_PER_HOUR))
    return { mode: 'walk', minutes, walkMinutes: minutes }
  }

  const minutes = Math.round(TRANSIT_BASE_MINUTES + minutesFor(travelKm, TRANSIT_KM_PER_HOUR))
  return from.hardByTransit || to.hardByTransit
    ? { mode: 'taxi', minutes, walkMinutes: 0 }
    : { mode: 'transit', minutes, walkMinutes: TRANSIT_WALK_MINUTES }
}
