import type { CourseInput, PlaceRef, ResolvedPlace } from '../course/types'
import { DEFAULT_ORIGIN } from './default-origin'
import type { KakaoRef } from './edit-input'
import { SEARCH_MAX_PAGES, type PlaceSearch } from './search'

export type ResolveResult =
  | { status: 'found'; place: ResolvedPlace }
  | { status: 'missing' } // "다시 확인 필요"
  | { status: 'unavailable' } // "다시 시도"

export type PlaceStatus = { status: 'checking' } | ResolveResult

export type PlaceStatuses = Record<string, PlaceStatus>

/** 확인된 장소 정보. 아직 찾지 못했으면 null이다. */
export function placeOf(ref: PlaceRef, places: PlaceStatuses): ResolvedPlace | null {
  if (ref.kind === 'default-origin') return DEFAULT_ORIGIN
  const found = places[ref.placeId]
  return found?.status === 'found' ? found.place : null
}

/** 화면에 보여줄 이름. 확인되기 전에는 사용자가 쓴 검색어를 보여준다. */
export function displayName(ref: PlaceRef, places: PlaceStatuses): string {
  return placeOf(ref, places)?.name ?? (ref.kind === 'kakao' ? ref.query : '')
}

/** 입력에 있는 카카오 장소. 출발지, 목적지, 가고 싶은 곳 순서다. */
export function kakaoRefs({ origin, destination, entries }: CourseInput): KakaoRef[] {
  return [origin, destination, ...entries.map((e) => e.ref)].filter((ref) => ref.kind === 'kakao')
}

/** 장소 ID로 바로 조회할 수 없어, 저장한 검색어로 찾아 ID가 같은 장소를 고른다. */
export async function resolvePlace(ref: KakaoRef, search: PlaceSearch): Promise<ResolveResult> {
  for (let page = 1; page <= SEARCH_MAX_PAGES; page++) {
    const result = await search(ref.query, page)
    if (result.status === 'unavailable') return { status: 'unavailable' }
    if (result.status === 'none') break
    const place = result.places.find((p) => p.placeId === ref.placeId)
    if (place) return { status: 'found', place }
    if (!result.hasMore) break
  }
  return { status: 'missing' }
}

/** 여러 곳을 함께 찾고, 찾는 대로 알린다. 같은 장소가 두 번 있으면 한 번만 알린다. */
export async function resolvePlaces(
  refs: KakaoRef[],
  search: PlaceSearch,
  onResult: (placeId: string, result: ResolveResult) => void,
): Promise<void> {
  const placeIds = [...new Set(refs.map((ref) => ref.placeId))]
  await Promise.all(
    placeIds.map(async (placeId) => {
      // 출발지와 목적지가 같은 장소인데 검색어가 다를 수 있다. 하나로 못 찾으면 다음 것으로 찾는다.
      const queries = [...new Set(refs.filter((r) => r.placeId === placeId).map((r) => r.query))]
      let result: ResolveResult = { status: 'missing' }
      for (const query of queries) {
        result = await resolvePlace({ kind: 'kakao', placeId, query }, search)
        if (result.status !== 'missing') break
      }
      onResult(placeId, result)
    }),
  )
}
