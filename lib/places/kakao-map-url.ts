import type { LegMode, ResolvedPlace } from '../course/types'

// 주소 형식: https://apis.map.kakao.com/web/guide/ 의 "카카오맵 URL"

const KAKAO_MAP = 'https://map.kakao.com/link'
const BY: Record<LegMode, string> = { transit: 'traffic', walk: 'walk', taxi: 'car' }

/** 이름, 위도, 경도를 한 칸으로 만든다. 쉼표와 빗금은 칸을 나누는 글자라 이름에서 뺀다. */
function pointPart({ name, lat, lng }: ResolvedPlace): string {
  const safeName = name.replace(/[,/\\\s]+/g, ' ').trim()
  return `${encodeURIComponent(safeName)},${lat},${lng}`
}

/** 두 장소 사이의 길찾기를 이동 수단에 맞춰 연다. */
export function kakaoRouteUrl(from: ResolvedPlace, to: ResolvedPlace, mode: LegMode): string {
  return `${KAKAO_MAP}/by/${BY[mode]}/${pointPart(from)}/${pointPart(to)}`
}
