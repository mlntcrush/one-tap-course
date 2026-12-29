'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAiPlaces, type AiPlaces } from './use-ai-places'
import { clockTime } from '@/lib/course/format'
import { replanCourse, replanTrip } from '@/lib/course/replan'
import { courseOf, planCourses, type Course, type CourseKind, type Trip } from '@/lib/course/trip'
import type { CourseInput, LatLng, VisitOrder } from '@/lib/course/types'
import { buildTrip, minuteOfDay } from '@/lib/places/build-trip'
import {
  INITIAL_INPUT,
  putPlace,
  removeEntry,
  updateEntry,
  type EntrySettings,
  type KakaoRef,
  type PickTarget,
} from '@/lib/places/edit-input'
import { findPlanBlocker } from '@/lib/places/plan-blocker'
import { kakaoRefs, resolvePlaces, type PlaceStatuses } from '@/lib/places/resolve'
import type { FoundPlace, PlaceSearch } from '@/lib/places/search'
import { clearConfirmed, loadConfirmed, saveConfirmed } from '@/lib/storage/confirmed'
import { loadDraft, saveDraft } from '@/lib/storage/draft'
import { courseKey, loadVisited, saveVisited } from '@/lib/storage/visited'

/** 검색에서 고른 장소를 쓸 곳. `ai-row`는 AI 결과의 한 줄을 바꾼다. */
export type SearchTarget = PickTarget | { kind: 'ai-row'; rowId: number }

export type Sheet =
  | { type: 'search'; target: SearchTarget; query?: string }
  | { type: 'place-settings'; placeId: string }
  | { type: 'departure' }
  | { type: 'paste' }
  | { type: 'ai-result' }
  | { type: 'ai-unavailable' }
  | { type: 'segment'; kind: CourseKind; legIndex: number }
  | { type: 'reorder'; kind: CourseKind }
  | { type: 'visited' }
  | { type: 'no-location' }

export type SheetType = Sheet['type']

export type AppState = {
  /** `restoring`은 확정한 코스의 장소를 다시 찾는 동안이다. */
  screen: 'input' | 'restoring' | 'result'
  /** 사용자가 넣은 내용. 브라우저에 저장한다. */
  input: CourseInput
  /** 카카오에서 받은 정보와 찾은 상태. 장소 ID로 찾는다. 저장하지 않는다. */
  places: PlaceStatuses
  /** 저장된 내용을 읽었는지. 서버와 브라우저의 첫 화면은 늘 false다. */
  restored: boolean
  pasteText: string
  /** "코스 짜기"를 누른 순간의 장소와 출발 시각. 카카오 정보가 있어 저장하지 않는다. */
  trip: Trip | null
  activeCourse: CourseKind
  /** "내 순서". 저장하지 않는다(PRD 7.1절). */
  mineOrder: VisitOrder | null
  /** 확정했는지. 확정하면 `activeCourse` 하나만 보여준다. */
  confirmed: boolean
  /** 남은 곳만 다시 짠 것. 현재 위치가 들어 있어 저장하지 않는다(PRD 7.3절). */
  replan: Trip | null
  /** 다녀온 곳의 장소 ID. 어느 코스의 체크인지 함께 둔다. */
  visited: { key: string; placeIds: string[] } | null
  sheet: Sheet | null
  toast: { message: string; key: number } | null
}

const INITIAL_STATE: AppState = {
  screen: 'input',
  input: INITIAL_INPUT,
  places: {},
  restored: false,
  pasteText: '',
  trip: null,
  activeCourse: 'fast',
  mineOrder: null,
  confirmed: false,
  replan: null,
  visited: null,
  sheet: null,
  toast: null,
}

type Patch = Partial<AppState> | ((s: AppState) => Partial<AppState>)

type AppContextValue = {
  state: AppState
  patch: (p: Patch) => void
  /** 화면에 보여줄 코스. 다시 짰으면 그 결과 하나다. */
  courses: Course[]
  /** 다시 짜기 전의 코스에서 고른 것. 확정한 뒤에는 확정한 코스다. */
  activePlan: Course | null
  search: PlaceSearch
  openSheet: (sheet: Sheet) => void
  closeSheet: () => void
  showToast: (message: string) => void
  pickPlace: (target: PickTarget, place: FoundPlace, query: string) => void
  removePlace: (placeId: string) => void
  updateSettings: (placeId: string, settings: EntrySettings) => void
  retryUnavailable: () => void
  planCourse: () => void
  backToInput: () => void
  saveMyOrder: (order: VisitOrder) => void
  confirmCourse: (kind: CourseKind) => void
  reopenCourse: () => void
  /** 확정한 코스에서 다녀온 곳의 장소 ID */
  visitedIds: string[]
  toggleVisited: (placeId: string, on: boolean) => void
  replanFrom: (here: LatLng) => void
  backToOriginal: () => void
  ai: AiPlaces
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ search, children }: { search: PlaceSearch; children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(INITIAL_STATE)

  const patch = useCallback((p: Patch) => {
    setState((s) => ({ ...s, ...(typeof p === 'function' ? p(s) : p) }))
  }, [])

  const openSheet = useCallback((sheet: Sheet) => patch({ sheet }), [patch])
  const closeSheet = useCallback(() => patch({ sheet: null }), [patch])

  const showToast = useCallback(
    (message: string) => patch({ toast: { message, key: Date.now() } }),
    [patch],
  )

  const checkPlaces = useCallback(
    (refs: KakaoRef[]) => {
      const checking = refs.map((ref) => [ref.placeId, { status: 'checking' }] as const)
      patch((s) => ({ places: { ...s.places, ...Object.fromEntries(checking) } }))
      void resolvePlaces(refs, search, (placeId, result) =>
        // 기다리는 동안 사용자가 직접 찾아 넣었으면 그것을 지킨다
        patch((s) =>
          s.places[placeId]?.status === 'checking'
            ? { places: { ...s.places, [placeId]: result } }
            : {},
        ),
      )
    },
    [patch, search],
  )

  const restoreStarted = useRef(false)
  useEffect(() => {
    if (restoreStarted.current) return
    restoreStarted.current = true
    const confirmed = loadConfirmed()
    const input = confirmed?.input ?? loadDraft() ?? INITIAL_INPUT
    patch({
      input,
      restored: true,
      ...(confirmed ? { screen: 'restoring', activeCourse: confirmed.kind } : {}),
    })
    checkPlaces(kakaoRefs(input))
  }, [patch, checkPlaces])

  // 확정한 코스의 장소를 모두 다시 찾으면 결과를 열고, 찾지 못한 곳이 있으면 입력 화면에서 고치게 한다
  const restoreBlocker =
    state.screen === 'restoring' ? findPlanBlocker(state.input, state.places) : 'checking'
  useEffect(() => {
    if (restoreBlocker === 'checking' || restoreBlocker === 'unavailable') return
    if (restoreBlocker !== null) {
      clearConfirmed()
      patch({ screen: 'input' })
      return
    }
    patch((s) => {
      const trip = buildTrip(s.input, s.places, minuteOfDay(new Date()))
      // "내 순서"는 저장하지 않으므로 확정하기 전으로 돌아간다. PRD CF-4.
      const isMine = s.activeCourse === 'mine'
      return { screen: 'result', trip, confirmed: !isMine, activeCourse: isMine ? 'fast' : s.activeCourse }
    })
  }, [restoreBlocker, patch])

  useEffect(() => {
    if (state.restored) saveDraft(state.input)
  }, [state.restored, state.input])

  const retryUnavailable = useCallback(
    () =>
      checkPlaces(
        kakaoRefs(state.input).filter((ref) => state.places[ref.placeId]?.status === 'unavailable'),
      ),
    [checkPlaces, state.input, state.places],
  )

  const pickPlace = useCallback(
    (target: PickTarget, place: FoundPlace, query: string) =>
      patch((s) => ({
        input: putPlace(s.input, target, { kind: 'kakao', placeId: place.placeId, query }),
        places: { ...s.places, [place.placeId]: { status: 'found', place } },
        sheet: null,
      })),
    [patch],
  )

  const removePlace = useCallback(
    (placeId: string) => patch((s) => ({ input: removeEntry(s.input, placeId) })),
    [patch],
  )

  const updateSettings = useCallback(
    (placeId: string, settings: EntrySettings) =>
      patch((s) => ({ input: updateEntry(s.input, placeId, settings) })),
    [patch],
  )

  const planCourse = useCallback(() => {
    clearConfirmed()
    patch((s) => {
      const trip = buildTrip(s.input, s.places, minuteOfDay(new Date()))
      return trip
        ? { screen: 'result', trip, activeCourse: 'fast', mineOrder: null, confirmed: false, replan: null, sheet: null }
        : {}
    })
  }, [patch])

  const backToInput = useCallback(() => {
    clearConfirmed()
    patch({ screen: 'input', mineOrder: null, sheet: null })
  }, [patch])

  const saveMyOrder = useCallback(
    (mineOrder: VisitOrder) => patch({ mineOrder, activeCourse: 'mine', sheet: null }),
    [patch],
  )

  const confirmCourse = useCallback(
    (kind: CourseKind) => {
      const { trip, input } = state
      if (!trip) return
      const isNow = input.departure.mode === 'now'
      const departAt = isNow ? minuteOfDay(new Date()) : trip.departAt
      const fixed: CourseInput = { ...input, departure: { mode: 'set', minuteOfDay: departAt } }
      saveConfirmed({ kind, input: fixed })
      patch({ input: fixed, trip: { ...trip, departAt }, activeCourse: kind, confirmed: true, sheet: null })
      // "20분으로"라고 읽으므로 늘 "으로"를 붙인다
      if (isNow) showToast(`출발 시각을 ${clockTime(departAt)}으로 고정했어요`)
    },
    [state, patch, showToast],
  )

  const reopenCourse = useCallback(() => {
    clearConfirmed()
    patch({ confirmed: false, sheet: null })
  }, [patch])

  const visitedKey = useMemo(() => courseKey(state.input), [state.input])
  const visitedIds = useMemo(
    () => (state.visited?.key === visitedKey ? state.visited.placeIds : loadVisited(visitedKey)),
    [state.visited, visitedKey],
  )

  const toggleVisited = useCallback(
    (placeId: string, on: boolean) => {
      const others = visitedIds.filter((id) => id !== placeId)
      const placeIds = on ? [...others, placeId] : others
      saveVisited(visitedKey, placeIds)
      patch({ visited: { key: visitedKey, placeIds } })
    },
    [patch, visitedIds, visitedKey],
  )

  const replanFrom = useCallback(
    (here: LatLng) =>
      patch((s) =>
        s.trip ? { replan: replanTrip(s.trip, visitedIds, here, minuteOfDay(new Date())), sheet: null } : {},
      ),
    [patch, visitedIds],
  )

  const backToOriginal = useCallback(() => patch({ replan: null, sheet: null }), [patch])

  const { trip, mineOrder, replan, activeCourse } = state
  const planned = useMemo(() => {
    if (!trip) return []
    return [...planCourses(trip), ...(mineOrder ? [courseOf(trip, 'mine', mineOrder)] : [])]
  }, [trip, mineOrder])
  const courses = useMemo(
    () => (replan ? [replanCourse(replan, activeCourse)] : planned),
    [replan, activeCourse, planned],
  )
  const activePlan = planned.find((course) => course.kind === activeCourse) ?? planned[0] ?? null

  const ai = useAiPlaces(state, patch, search, showToast)

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      patch,
      courses,
      activePlan,
      search,
      openSheet,
      closeSheet,
      showToast,
      pickPlace,
      removePlace,
      updateSettings,
      retryUnavailable,
      planCourse,
      backToInput,
      saveMyOrder,
      confirmCourse,
      reopenCourse,
      visitedIds,
      toggleVisited,
      replanFrom,
      backToOriginal,
      ai,
    }),
    [
      state,
      patch,
      courses,
      activePlan,
      search,
      openSheet,
      closeSheet,
      showToast,
      pickPlace,
      removePlace,
      updateSettings,
      retryUnavailable,
      planCourse,
      backToInput,
      saveMyOrder,
      confirmCourse,
      reopenCourse,
      visitedIds,
      toggleVisited,
      replanFrom,
      backToOriginal,
      ai,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}

/** Local draft that resets from `init` every time a sheet opens. */
export function useDraft<T>(open: boolean, init: () => T) {
  const [draft, setDraft] = useState(init)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setDraft(init())
  }
  return [draft, setDraft] as const
}

/** Returns the sheet payload while open, and keeps the last payload during the close animation. */
export function useSheet<T extends SheetType>(type: T) {
  const { state, closeSheet } = useApp()
  const current = state.sheet?.type === type ? (state.sheet as Extract<Sheet, { type: T }>) : null
  const [last, setLast] = useState(current)
  if (current && current !== last) setLast(current)
  return { open: current !== null, sheet: current ?? last, close: closeSheet }
}
