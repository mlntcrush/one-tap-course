import { useCallback, useMemo, useRef, useState } from 'react'
import type { AppState } from './app-state'
import { addRows, findMoreSameNames, matchPlaces, selectionOf, type AiMatch, type AiRow } from '@/lib/ai/candidates'
import { requestExtraction } from '@/lib/ai/request-extraction'
import type { ExtractedPlace } from '@/lib/ai/schema'
import { PIN_LABEL } from '@/lib/course/format'
import { placeOf } from '@/lib/places/resolve'
import type { FoundPlace, PlaceSearch } from '@/lib/places/search'

type Patch = (p: Partial<AppState> | ((s: AppState) => Partial<AppState>)) => void

type AiState = {
  status: 'idle' | 'loading' | 'ready' | 'search-unavailable'
  extracted: ExtractedPlace[]
  match: AiMatch
}

const NOTHING: AiMatch = { rows: [], unmatched: [] }
const IDLE: AiState = { status: 'idle', extracted: [], match: NOTHING }

/** AI로 장소 넣기(A-4 ~ A-6)의 상태. 붙여 넣은 글과 결과는 저장하지 않는다. */
export function useAiPlaces(
  state: AppState,
  patch: Patch,
  search: PlaceSearch,
  showToast: (message: string) => void,
) {
  const [ai, setAi] = useState<AiState>(IDLE)
  const latest = useRef(0)
  const { input, places, pasteText } = state

  const entryPlaces = useMemo(
    () => input.entries.flatMap((entry) => placeOf(entry.ref, places) ?? []),
    [input.entries, places],
  )

  /** 찾은 이름을 카카오에서 찾는다. AI는 다시 부르지 않는다. */
  const match = async (extracted: ExtractedPlace[], turn: number) => {
    const found = await matchPlaces(extracted, search, input, entryPlaces)
    if (turn !== latest.current) return
    setAi({ status: found ? 'ready' : 'search-unavailable', extracted, match: found ?? NOTHING })
    patch({ sheet: { type: 'ai-result' } })
  }

  const start = async () => {
    const turn = ++latest.current
    setAi({ ...IDLE, status: 'loading' })
    const extracted = await requestExtraction(pasteText)
    if (turn !== latest.current) return // 그사이 닫았다. 늦게 온 답은 버린다
    if (!extracted) {
      setAi(IDLE)
      patch({ sheet: { type: 'ai-unavailable' } })
      return
    }
    await match(extracted, turn)
  }

  const retryMatch = async () => {
    const turn = ++latest.current
    setAi((a) => ({ ...a, status: 'loading' }))
    await match(ai.extracted, turn)
  }

  /** 닫으면 기다리던 답과 찾은 결과를 버린다. 쓴 글은 남긴다. */
  const cancel = useCallback(() => {
    latest.current += 1
    setAi(IDLE)
    patch({ sheet: null })
  }, [patch])

  const updateRow = (rowId: number, change: Partial<AiRow>) =>
    setAi((a) => ({
      ...a,
      match: { ...a.match, rows: a.match.rows.map((r) => (r.id === rowId ? { ...r, ...change } : r)) },
    }))

  const choose = (rowId: number, place: FoundPlace, query: string) =>
    updateRow(rowId, { choice: { place, query }, checked: true })

  /** A-1에서 다른 곳을 골랐다. 이름이 같은 곳을 고르던 줄도 이것으로 정해진다. */
  const replace = (rowId: number, place: FoundPlace, query: string) => {
    updateRow(rowId, { choice: { place, query }, checked: true, sameNames: [], nextPage: null })
    patch({ sheet: { type: 'ai-result' } })
  }

  /** 연결되지 않으면 false를 돌려준다. */
  const showMore = async (row: AiRow): Promise<boolean> => {
    const turn = latest.current
    const more = await findMoreSameNames(row, search)
    if (turn !== latest.current) return true
    if (more) updateRow(row.id, { sameNames: more.sameNames, nextPage: more.nextPage })
    return more !== null
  }

  const add = () => {
    const { selected, canAdd } = selectionOf(ai.match.rows, input)
    if (!canAdd) return
    const { input: next, droppedPins } = addRows(input, selected)
    const found = selected.flatMap(({ choice }) =>
      choice ? [[choice.place.placeId, { status: 'found' as const, place: choice.place }] as const] : [],
    )
    latest.current += 1
    setAi(IDLE)
    patch((s) => ({
      input: next,
      places: { ...s.places, ...Object.fromEntries(found) },
      pasteText: '',
      sheet: null,
    }))
    if (droppedPins.length > 0) {
      const names = droppedPins.map(({ name, pin }) => `${name} (${PIN_LABEL[pin]})`).join(', ')
      showToast(`이미 고정한 곳이 있어서 그대로 뒀어요\n고정하지 않고 넣은 곳: ${names}`)
    }
  }

  return { ...ai, entryPlaces, start, retryMatch, cancel, updateRow, choose, replace, showMore, add }
}

export type AiPlaces = ReturnType<typeof useAiPlaces>
