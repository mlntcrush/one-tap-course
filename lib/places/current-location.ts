import type { LatLng } from '../course/types'

const LOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 10_000,
  maximumAge: 30_000,
}

/**
 * 끝내 답이 없을 때 포기하는 시간. 브라우저의 시간 제한은 권한을 허용한 뒤부터 세고,
 * 앱 안의 브라우저는 권한 창도 오류도 없이 멈출 수 있다.
 */
export const LOCATION_GIVE_UP_MS = 20_000

/** 현재 위치를 한 번 받는다. 거부, 실패, 시간 초과는 모두 null이다. PRD RE-3. */
export function findCurrentLocation(
  geolocation: Pick<Geolocation, 'getCurrentPosition'> | undefined,
): Promise<LatLng | null> {
  return new Promise((resolve) => {
    if (!geolocation) return resolve(null)
    const giveUp = setTimeout(() => resolve(null), LOCATION_GIVE_UP_MS)
    const finish = (location: LatLng | null) => {
      clearTimeout(giveUp)
      resolve(location)
    }
    try {
      geolocation.getCurrentPosition(
        ({ coords }) => finish({ lat: coords.latitude, lng: coords.longitude }),
        () => finish(null),
        LOCATION_OPTIONS,
      )
    } catch {
      finish(null)
    }
  })
}
