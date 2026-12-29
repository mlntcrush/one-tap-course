import type { CourseInput } from '../course/types'
import { placeIdOf } from '../places/edit-input'
import { browserStorage } from './browser-storage'

const VISITED_KEY = 'course-visited'
const VERSION = 1
/** 체크가 끝없이 쌓이지 않게 최근에 쓴 코스만 남긴다. */
const MAX_COURSES = 10

type VisitedStorage = Pick<Storage, 'getItem' | 'setItem'>
type VisitedCourse = { key: string; placeIds: string[] }

/** 같은 코스인지 가리는 열쇠. 출발 시각, 코스 종류, 넣은 순서, 검색어는 보지 않는다. PRD RE-9. */
export function courseKey({ origin, destination, entries }: CourseInput): string {
  const originId = placeIdOf(origin)
  return JSON.stringify([
    originId,
    destination.kind === 'same-as-origin' ? originId : placeIdOf(destination),
    entries.map((e) => [e.ref.placeId, e.stayMinutes, e.pin, e.hardByTransit].join(':')).sort(),
  ])
}

/** 다녀온 곳의 장소 ID. 저장한 것이 없으면 비어 있다. */
export function loadVisited(key: string, storage: VisitedStorage | null = browserStorage()): string[] {
  return readAll(storage).find((course) => course.key === key)?.placeIds ?? []
}

export function saveVisited(
  key: string,
  placeIds: string[],
  storage: VisitedStorage | null = browserStorage(),
): void {
  const others = readAll(storage).filter((course) => course.key !== key)
  const courses = [{ key, placeIds }, ...others].slice(0, MAX_COURSES)
  try {
    storage?.setItem(VISITED_KEY, JSON.stringify({ version: VERSION, courses }))
  } catch {
    // 새로고침하면 체크가 사라질 뿐이다
  }
}

function readAll(storage: VisitedStorage | null): VisitedCourse[] {
  try {
    const saved = JSON.parse(storage?.getItem(VISITED_KEY) ?? 'null')
    return saved?.version === VERSION && Array.isArray(saved.courses)
      ? saved.courses.filter(isVisitedCourse)
      : []
  } catch {
    return []
  }
}

function isVisitedCourse(v: unknown): v is VisitedCourse {
  if (typeof v !== 'object' || v === null) return false
  const { key, placeIds } = v as Record<string, unknown>
  return (
    typeof key === 'string' && Array.isArray(placeIds) && placeIds.every((id) => typeof id === 'string')
  )
}
