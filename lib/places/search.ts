import type { ResolvedPlace } from '../course/types'

export type FoundPlace = ResolvedPlace & { placeId: string }

export type SearchResult =
  | { status: 'found'; places: FoundPlace[]; hasMore: boolean }
  | { status: 'none' }
  | { status: 'unavailable' }

/** 장소 검색. 화면은 이 형식만 안다. 실패도 예외가 아니라 `unavailable`로 돌려준다. */
export type PlaceSearch = (query: string, page: number) => Promise<SearchResult>

export const SEARCH_PAGE_SIZE = 15
export const SEARCH_MAX_PAGES = 3
