import { createKakaoLoader, type KakaoPlace, type KakaoServices } from './kakao-loader'
import {
  SEARCH_MAX_PAGES,
  SEARCH_PAGE_SIZE,
  type FoundPlace,
  type PlaceSearch,
  type SearchResult,
} from './search'

const SEARCH_TIMEOUT_MS = 10_000

export function createKakaoSearch(
  loadServices: () => Promise<KakaoServices>,
  timeoutMs = SEARCH_TIMEOUT_MS,
): PlaceSearch {
  return async (query, page) => {
    try {
      return await searchOnce(await loadServices(), query, page, timeoutMs)
    } catch (error) {
      console.warn('장소 검색 실패:', error instanceof Error ? error.message : error)
      return { status: 'unavailable' }
    }
  }
}

function searchOnce({ Places, Status }: KakaoServices, query: string, page: number, timeoutMs: number) {
  return new Promise<SearchResult>((resolve) => {
    const timer = setTimeout(() => resolve({ status: 'unavailable' }), timeoutMs)
    new Places().keywordSearch(
      query,
      (result, status, pagination) => {
        clearTimeout(timer)
        if (status === Status.OK) {
          resolve({
            status: 'found',
            places: (result as KakaoPlace[]).map(toFoundPlace),
            hasMore: page < SEARCH_MAX_PAGES && !!pagination?.hasNextPage,
          })
        } else if (status === Status.ZERO_RESULT) {
          resolve({ status: 'none' })
        } else {
          // ERROR만이 아니다. 연결이 끊기면 상태가 비어 온다(2026-12-29 실제 SDK에서 확인).
          resolve({ status: 'unavailable' })
        }
      },
      { page, size: SEARCH_PAGE_SIZE },
    )
  })
}

const toFoundPlace = (place: KakaoPlace): FoundPlace => ({
  placeId: place.id,
  name: place.place_name,
  address: place.road_address_name || place.address_name,
  lat: Number(place.y),
  lng: Number(place.x),
})

export const kakaoSearch = createKakaoSearch(
  createKakaoLoader({ appKey: process.env.NEXT_PUBLIC_KAKAO_MAP_KEY }),
)
