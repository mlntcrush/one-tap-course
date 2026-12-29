import { DEFAULT_STAY_MINUTES, MAX_PLACES } from '../course/rules'
import type { CourseEntry, CourseInput, PlaceRef } from '../course/types'
import { SEOUL_STATION_PLACE_ID } from './default-origin'

export type KakaoRef = CourseEntry['ref']
export type EntrySettings = Omit<CourseEntry, 'ref'>

/** 검색에서 고른 장소를 어디에 넣을지. `replace`는 "다시 찾기"로 그 줄만 바꾼다. */
export type PickTarget =
  | { kind: 'add' }
  | { kind: 'replace'; placeId: string }
  | { kind: 'origin' }
  | { kind: 'destination' }

export const INITIAL_INPUT: CourseInput = {
  origin: { kind: 'default-origin' },
  destination: { kind: 'same-as-origin' },
  departure: { mode: 'now' },
  entries: [],
}

/** 카카오 장소 ID. 기본 출발지는 앱에 적어 둔 서울역의 ID다. */
export function placeIdOf(ref: PlaceRef | { kind: 'same-as-origin' }): string | null {
  if (ref.kind === 'kakao') return ref.placeId
  return ref.kind === 'default-origin' ? SEOUL_STATION_PLACE_ID : null
}

/** 이미 넣어서 고를 수 없는 장소의 ID. 출발지와 목적지가 서로 같은 것은 허용한다. */
export function takenPlaceIds(input: CourseInput, target: PickTarget): Set<string> {
  const entryIds = input.entries.map((entry) => entry.ref.placeId)
  if (target.kind === 'origin' || target.kind === 'destination') return new Set(entryIds)

  const others = target.kind === 'replace' ? entryIds.filter((id) => id !== target.placeId) : entryIds
  const ends = [placeIdOf(input.origin), placeIdOf(input.destination)]
  return new Set([...others, ...ends.filter((id) => id !== null)])
}

/** 고른 장소를 넣는다. 이미 넣은 장소이거나 자리가 없으면 그대로 돌려준다. */
export function putPlace(input: CourseInput, target: PickTarget, ref: KakaoRef): CourseInput {
  if (takenPlaceIds(input, target).has(ref.placeId)) return input

  switch (target.kind) {
    case 'origin':
      return { ...input, origin: ref }
    case 'destination':
      return { ...input, destination: ref }
    case 'replace':
      return {
        ...input,
        entries: input.entries.map((e) => (e.ref.placeId === target.placeId ? { ...e, ref } : e)),
      }
    case 'add': {
      if (input.entries.length >= MAX_PLACES) return input
      const entry: CourseEntry = {
        ref,
        stayMinutes: DEFAULT_STAY_MINUTES,
        pin: 'none',
        hardByTransit: false,
      }
      return { ...input, entries: [...input.entries, entry] }
    }
  }
}

export function removeEntry(input: CourseInput, placeId: string): CourseInput {
  return { ...input, entries: input.entries.filter((e) => e.ref.placeId !== placeId) }
}

/** 설정을 저장한다. 같은 자리에 고정한 다른 장소가 있으면 그 고정을 푼다. */
export function updateEntry(input: CourseInput, placeId: string, settings: EntrySettings): CourseInput {
  return {
    ...input,
    entries: input.entries.map((entry) => {
      if (entry.ref.placeId === placeId) return { ...entry, ...settings }
      if (settings.pin !== 'none' && entry.pin === settings.pin) return { ...entry, pin: 'none' }
      return entry
    }),
  }
}

/** 같은 장소나 같은 고정이 겹치는지. 저장된 값을 읽을 때 검사한다. */
export function hasOverlap(input: CourseInput): boolean {
  const pins = input.entries.map((e) => e.pin).filter((pin) => pin !== 'none')
  if (new Set(pins).size < pins.length) return true
  return input.entries.some((entry, i) => {
    const others = { ...input, entries: input.entries.filter((_, j) => j !== i) }
    return takenPlaceIds(others, { kind: 'add' }).has(entry.ref.placeId)
  })
}
