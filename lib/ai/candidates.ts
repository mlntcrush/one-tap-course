import { findFarAway } from '../course/far-away'
import { DEFAULT_STAY_MINUTES, MAX_PLACES } from '../course/rules'
import type { CourseInput, PinMode, ResolvedPlace } from '../course/types'
import { putPlace, takenPlaceIds, updateEntry } from '../places/edit-input'
import type { FoundPlace, PlaceSearch } from '../places/search'
import type { ExtractedPlace } from './schema'

/** AI 결과 확인(A-5)의 한 줄 */
export type AiRow = {
  id: number
  /** AI가 글에서 읽은 이름 */
  name: string
  stayMinutes: number | null
  pin: PinMode
  checked: boolean
  /** 넣을 장소와 그것을 찾은 검색어. 이름이 같은 곳이 여럿이면 고를 때까지 null이다. */
  choice: { place: FoundPlace; query: string } | null
  /** 이름이 똑같아 골라야 하는 곳들. 고를 것이 없으면 비어 있다. */
  sameNames: FoundPlace[]
  /** 이름이 같은 곳을 더 찾을 쪽. 더 없으면 null */
  nextPage: number | null
}

export type AiMatch = {
  rows: AiRow[]
  /** 카카오에서 찾지 못한 이름 */
  unmatched: string[]
}

/** 찾은 이름을 하나씩 카카오에서 검색한다. 하나라도 연결되지 않으면 null이다. PRD AI-2 ~ AI-4. */
export async function matchPlaces(
  extracted: ExtractedPlace[],
  search: PlaceSearch,
  input: CourseInput,
  entryPlaces: ResolvedPlace[],
): Promise<AiMatch | null> {
  const results = await Promise.all(extracted.map(({ name }) => search(name, 1)))
  if (results.some((result) => result.status === 'unavailable')) return null

  const rows: AiRow[] = []
  const unmatched: string[] = []
  extracted.forEach((item, id) => {
    const result = results[id]
    if (result.status !== 'found') {
      unmatched.push(item.name)
      return
    }
    const [first] = result.places
    const sameNames = result.places.filter((place) => place.name === first.name)
    const isAmbiguous = sameNames.length > 1
    const twin = isAmbiguous ? undefined : rows.find((r) => r.choice?.place.placeId === first.placeId)
    if (twin) {
      // 다른 이름으로 같은 곳을 또 말했다. 한 줄로 합친다
      twin.stayMinutes ??= item.stayMinutes
      if (twin.pin === 'none') twin.pin = item.pin
      return
    }
    rows.push({
      ...item,
      id,
      checked: true,
      choice: isAmbiguous ? null : { place: first, query: item.name },
      sameNames: isAmbiguous ? sameNames : [],
      nextPage: isAmbiguous && result.hasMore ? 2 : null,
    })
  })

  // 이미 넣은 곳과 멀리 있는 곳은 체크를 푼 채로 보여준다. PRD AI-8.
  const notes = rowNotes(rows, input, entryPlaces)
  return {
    rows: rows.map((row) => {
      const { taken, far } = notes.get(row.id)!
      return { ...row, checked: !taken && !far }
    }),
    unmatched,
  }
}

/** 이름이 같은 곳을 다음 쪽에서 더 찾는다. 연결되지 않으면 null이다. */
export async function findMoreSameNames(row: AiRow, search: PlaceSearch): Promise<AiRow | null> {
  if (row.nextPage === null) return row
  const result = await search(row.name, row.nextPage)
  if (result.status === 'unavailable') return null
  const known = new Set(row.sameNames.map((place) => place.placeId))
  const more = result.status === 'found' ? result.places : []
  return {
    ...row,
    sameNames: [
      ...row.sameNames,
      ...more.filter((p) => p.name === row.sameNames[0].name && !known.has(p.placeId)),
    ],
    nextPage: result.status === 'found' && result.hasMore ? row.nextPage + 1 : null,
  }
}

export type RowNote = { taken: boolean; far: boolean }

/** 줄마다 이미 넣은 곳인지, 멀리 있는 곳인지. 멀리 있는지는 넣은 곳과 찾은 곳을 함께 비교한다. */
export function rowNotes(
  rows: AiRow[],
  input: CourseInput,
  entryPlaces: ResolvedPlace[],
): Map<number, RowNote> {
  const takenIds = takenPlaceIds(input, { kind: 'add' })
  const isTaken = (row: AiRow) => row.choice !== null && takenIds.has(row.choice.place.placeId)
  const compared = rows.flatMap((row) =>
    row.choice && !isTaken(row) ? [{ id: row.id, place: row.choice.place }] : [],
  )
  const flags = findFarAway([...entryPlaces, ...compared.map((c) => c.place)]).slice(entryPlaces.length)
  const farIds = new Set(compared.filter((_, i) => flags[i]).map((c) => c.id))
  return new Map(rows.map((row) => [row.id, { taken: isTaken(row), far: farIds.has(row.id) }]))
}

/** 이 줄에서 고를 수 없는 장소의 ID: 이미 넣은 곳과 다른 줄에서 고른 곳 */
export function takenForRow(rows: AiRow[], rowId: number, input: CourseInput): Set<string> {
  const others = rows.flatMap((row) => (row.id !== rowId && row.choice ? [row.choice.place.placeId] : []))
  return new Set([...takenPlaceIds(input, { kind: 'add' }), ...others])
}

export type Selection = {
  selected: AiRow[]
  /** 더 넣을 수 있는 자리 */
  remaining: number
  /** "이대로 넣기"를 켤지. PRD AI-3, AI-9. */
  canAdd: boolean
}

export function selectionOf(rows: AiRow[], input: CourseInput): Selection {
  const takenIds = takenPlaceIds(input, { kind: 'add' })
  const selected = rows.filter(
    (row) => row.checked && !(row.choice && takenIds.has(row.choice.place.placeId)),
  )
  const remaining = MAX_PLACES - input.entries.length
  return {
    selected,
    remaining,
    canAdd:
      selected.length > 0 && selected.length <= remaining && selected.every((row) => row.choice !== null),
  }
}

/** 고른 줄을 목록 뒤에 더한다. 고정이 겹치면 있던 고정을 지키고, 넣지 못한 고정을 알려 준다. PRD AI-10. */
export function addRows(
  input: CourseInput,
  selected: AiRow[],
): { input: CourseInput; droppedPins: { name: string; pin: PinMode }[] } {
  const droppedPins: { name: string; pin: PinMode }[] = []
  let next = input
  for (const { choice, stayMinutes, pin } of selected) {
    if (!choice) continue
    const { placeId, name } = choice.place
    const conflict = pin !== 'none' && next.entries.some((entry) => entry.pin === pin)
    if (conflict) droppedPins.push({ name, pin })
    next = putPlace(next, { kind: 'add' }, { kind: 'kakao', placeId, query: choice.query })
    next = updateEntry(next, placeId, {
      stayMinutes: stayMinutes ?? DEFAULT_STAY_MINUTES,
      pin: conflict ? 'none' : pin,
      hardByTransit: false,
    })
  }
  return { input: next, droppedPins }
}
