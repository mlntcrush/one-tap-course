import type { ResolvedPlace } from '../course/types'

/**
 * 서울역(기차역)의 카카오 장소 ID. 카카오에서 "서울역"을 찾아 넣을 때 같은 곳인지 가리는 데만 쓴다.
 * 2026-12-29에 실제 검색에서 분류가 "기차역"인 유일한 결과이고 아래 좌표와 가까운 것을 확인했다.
 * 확인하지 못했으면 null로 둔다.
 */
export const SEOUL_STATION_PLACE_ID: string | null = '9113903'

/**
 * 기본 출발지. 카카오가 아닌 공공데이터의 좌표라 앱에 적어 둘 수 있다.
 * 출처: 한국철도공사_역 위치 정보_20240401, "서울본부,서울" 행. 이용허락범위 제한 없음.
 * https://www.data.go.kr/data/15127532/fileData.do (2026-12-29 확인)
 */
export const DEFAULT_ORIGIN: ResolvedPlace = {
  placeId: SEOUL_STATION_PLACE_ID,
  name: '서울역',
  address: '',
  lat: 37.55473,
  lng: 126.9708,
}
