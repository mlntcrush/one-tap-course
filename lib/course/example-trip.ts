import type { Trip, TripPlace } from './trip'
import type { ResolvedPlace } from './types'

// 테스트에서만 쓴다. PRD 6.5절의 예시이고 좌표는 docs/development-plan.md 1단계에 있는 값이다.

export const resolved = (placeId: string, name: string, lat: number, lng: number): ResolvedPlace => ({
  placeId,
  name,
  address: `${name}의 주소`,
  lat,
  lng,
})

export const visit = (place: ResolvedPlace, over: Partial<TripPlace> = {}): TripPlace => ({
  ...place,
  stayMinutes: 60,
  pin: 'none',
  hardByTransit: false,
  ...over,
})

export const SEOUL_STATION = resolved('station', '서울역', 37.5547, 126.9707)
export const HONGIK_STATION = resolved('hongik', '홍대입구역', 37.5572, 126.9245)

export const exampleTrip = (over: Partial<Trip> = {}): Trip => ({
  origin: SEOUL_STATION,
  destination: SEOUL_STATION,
  departAt: 13 * 60,
  places: [
    visit(resolved('gyeongbokgung', '경복궁', 37.5796, 126.977)),
    visit(resolved('ikseondong', '익선동', 37.5743, 126.9896), { stayMinutes: 90 }),
    visit(resolved('bukchon', '북촌한옥마을', 37.5826, 126.983)),
    visit(resolved('namsan', '남산서울타워', 37.5512, 126.9882), { pin: 'last' }),
  ],
  ...over,
})
