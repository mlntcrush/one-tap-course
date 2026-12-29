// 계산 규칙의 숫자. 근거는 docs/prd.md 6절.

export const EARTH_RADIUS_KM = 6371

/** 직선거리에 곱해 이동거리로 쓴다. */
export const DETOUR_FACTOR = 1.3

/** 직선거리가 이 값 이하이면 걷는다. */
export const WALK_MAX_STRAIGHT_KM = 1
export const WALK_KM_PER_HOUR = 4

export const TRANSIT_KM_PER_HOUR = 25
/** 정류장까지 걷고 기다리는 시간. 택시 권장 구간도 같은 식을 쓴다. */
export const TRANSIT_BASE_MINUTES = 10
export const TRANSIT_WALK_MINUTES = 6

/** 덜 걷는 코스가 빠른 코스보다 더 걸려도 되는 시간. */
export const LESS_WALK_MAX_EXTRA_MINUTES = 20

export const MINUTES_PER_DAY = 24 * 60
/** 막차 확인: 23:00부터 04:59까지 떠나는 대중교통 구간. */
export const LAST_TRAIN_FROM_MINUTE = 23 * 60
export const LAST_TRAIN_UNTIL_MINUTE = 5 * 60

/** 멀리 있는 곳: 다른 장소와 모두 이 직선거리를 넘게 떨어졌다. PRD IN-7. */
export const FAR_AWAY_STRAIGHT_KM = 100

// 입력할 수 있는 범위. 근거는 docs/prd.md 5.1절의 IN-2, IN-13, IN-14.
export const MAX_PLACES = 7
export const DEFAULT_STAY_MINUTES = 60
export const STAY_STEP_MINUTES = 30
export const MIN_STAY_MINUTES = 30
export const MAX_STAY_MINUTES = 8 * 60
