import type { CourseInput } from '../course/types'
import { kakaoRefs, type PlaceStatuses } from './resolve'

export type PlanBlocker = 'no-places' | 'checking' | 'unavailable' | 'missing'

/** "코스 짜기" 버튼 위에 보여줄 이유. 장소가 없을 때는 목록 자리에 이미 안내가 있다. */
export const PLAN_BLOCKER_REASON: Record<PlanBlocker, string | null> = {
  'no-places': null,
  checking: '넣은 장소를 확인하고 있어요',
  unavailable: '장소를 확인하지 못했어요. 다시 시도해 주세요',
  missing: '다시 확인이 필요한 곳이 있어요. 다시 찾거나 바꿔 주세요',
}

/** 코스를 짤 수 없는 이유. 짤 수 있으면 null이다. */
export function findPlanBlocker(
  input: CourseInput,
  places: PlaceStatuses,
): PlanBlocker | null {
  if (input.entries.length === 0) return 'no-places'
  const statuses = kakaoRefs(input).map((ref) => places[ref.placeId]?.status ?? 'checking')
  const order = ['checking', 'unavailable', 'missing'] as const
  return order.find((status) => statuses.includes(status)) ?? null
}
