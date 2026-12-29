import type { FoundPlace, PlaceSearch, SearchResult } from './search'

// 테스트에서만 쓴다. 화면 코드에서 부르지 않는다.

export const fakePlace = (placeId: string, over: Partial<FoundPlace> = {}): FoundPlace => ({
  placeId,
  name: `카카오이름${placeId}`,
  address: `카카오주소${placeId}`,
  lat: 37.123456,
  lng: 127.654321,
  ...over,
})

/** 검색어마다 쪽별 장소 ID를 정해 둔 가짜 검색. 없는 검색어는 "없음"이다. */
export function fakeSearch(pages: Record<string, (string[] | 'unavailable')[]>) {
  const calls: [string, number][] = []
  const search: PlaceSearch = async (query, page): Promise<SearchResult> => {
    calls.push([query, page])
    const found = pages[query]?.[page - 1]
    if (found === 'unavailable') return { status: 'unavailable' }
    if (!found) return { status: 'none' }
    return {
      status: 'found',
      places: found.map((id) => fakePlace(id)),
      hasMore: page < pages[query].length,
    }
  }
  return { search, calls }
}
