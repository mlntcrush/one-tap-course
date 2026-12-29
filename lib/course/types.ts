export type PinMode = 'none' | 'first' | 'last'

/** 저장해도 되는 장소 정보. 이름, 주소, 좌표를 넣지 않는다. */
export type PlaceRef =
  | { kind: 'kakao'; placeId: string; query: string }
  | { kind: 'default-origin' }

export type CourseEntry = {
  ref: Extract<PlaceRef, { kind: 'kakao' }>
  stayMinutes: number
  pin: PinMode
  hardByTransit: boolean
}

export type CourseInput = {
  origin: PlaceRef
  destination: PlaceRef | { kind: 'same-as-origin' }
  departure: { mode: 'now' } | { mode: 'set'; minuteOfDay: number }
  entries: CourseEntry[] // 사용자가 넣은 순서. 동점일 때 이 순서로 가린다
}

/** 카카오에서 받은 정보. 화면이 열려 있는 동안 메모리에만 둔다. */
export type ResolvedPlace = {
  placeId: string | null
  name: string
  address: string
  lat: number
  lng: number
}

/** 시각은 "13:19" 같은 글자가 아니라 출발일 0시부터 센 분으로 다룬다. 자정을 넘어도 계산이 맞다. */
export type Stop = { arriveAt: number; leaveAt: number }

export type LatLng = { lat: number; lng: number }

/** 계산에 넣는 값. 좌표를 찾고 "지금"을 시각으로 바꾼 뒤에 만든다. */
export type CourseRequest = {
  origin: LatLng
  destination: LatLng
  departAt: number
  places: RequestPlace[] // 사용자가 넣은 순서
}

export type RequestPlace = LatLng & Pick<CourseEntry, 'stayMinutes' | 'pin' | 'hardByTransit'>

/** 방문 순서. `CourseRequest.places`의 번호를 방문하는 차례로 적는다. */
export type VisitOrder = number[]

export type LegMode = 'walk' | 'transit' | 'taxi'

export type Travel = {
  mode: LegMode
  minutes: number
  walkMinutes: number
}

export type Leg = Travel & { checkLastTrain: boolean }

export type Schedule = {
  order: VisitOrder
  stops: Stop[] // 출발지, 방문하는 장소들, 목적지. 출발지와 목적지는 두 시각이 같다
  legs: Leg[] // legs[i]는 stops[i]에서 stops[i + 1]로 가는 구간
  arriveAt: number // 목적지에 도착하는 시각
  moveMinutes: number
  walkMinutes: number
  stayMinutes: number
}
