'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { COURSES, type Course, type CourseId } from '@/lib/mock-data'
import type { CourseInput } from '@/lib/course/types'
import {
  INITIAL_INPUT,
  putPlace,
  removeEntry,
  updateEntry,
  type EntrySettings,
  type KakaoRef,
  type PickTarget,
} from '@/lib/places/edit-input'
import { kakaoRefs, resolvePlaces, type PlaceStatuses } from '@/lib/places/resolve'
import type { FoundPlace, PlaceSearch } from '@/lib/places/search'
import { loadDraft, saveDraft } from '@/lib/storage/draft'

export type Sheet =
  | { type: 'search'; target: PickTarget; query?: string }
  | { type: 'place-settings'; placeId: string }
  | { type: 'departure' }
  | { type: 'paste'; loading?: boolean }
  | { type: 'ai-result'; variant: 'default' | 'ambiguous' | 'empty' }
  | { type: 'ai-unavailable' }
  | { type: 'segment'; courseId: CourseId; legIndex: number }
  | { type: 'reorder' }
  | { type: 'visited' }
  | { type: 'no-location' }

export type SheetType = Sheet['type']

export type AppState = {
  screen: 'input' | 'result'
  /** 사용자가 넣은 내용. 브라우저에 저장한다. */
  input: CourseInput
  /** 카카오에서 받은 정보와 찾은 상태. 장소 ID로 찾는다. 저장하지 않는다. */
  places: PlaceStatuses
  /** 저장된 내용을 읽었는지. 서버와 브라우저의 첫 화면은 늘 false다. */
  restored: boolean
  pasteText: string
  resultMode: 'normal' | 'replanned'
  courseSet: 'day' | 'night'
  hasMine: boolean
  activeCourse: CourseId
  sheet: Sheet | null
  toast: { message: string; key: number } | null
}

const INITIAL_STATE: AppState = {
  screen: 'input',
  input: INITIAL_INPUT,
  places: {},
  restored: false,
  pasteText: '',
  resultMode: 'normal',
  courseSet: 'day',
  hasMine: false,
  activeCourse: 'fast',
  sheet: null,
  toast: null,
}

type Patch = Partial<AppState> | ((s: AppState) => Partial<AppState>)

type AppContextValue = {
  state: AppState
  patch: (p: Patch) => void
  courses: Course[]
  search: PlaceSearch
  openSheet: (sheet: Sheet) => void
  closeSheet: () => void
  showToast: (message: string) => void
  pickPlace: (target: PickTarget, place: FoundPlace, query: string) => void
  removePlace: (placeId: string) => void
  updateSettings: (placeId: string, settings: EntrySettings) => void
  retryUnavailable: () => void
  planCourse: () => void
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
    const input = loadDraft() ?? INITIAL_INPUT
    patch({ input, restored: true })
    checkPlaces(kakaoRefs(input))
  }, [patch, checkPlaces])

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

  const planCourse = useCallback(
    () =>
      patch({
        screen: 'result',
        resultMode: 'normal',
        courseSet: 'day',
        hasMine: false,
        activeCourse: 'fast',
        sheet: null,
      }),
    [patch],
  )

  const courses = useMemo<Course[]>(() => {
    if (state.resultMode === 'replanned') return [COURSES.replanned]
    if (state.courseSet === 'night') return [COURSES.night]
    return [COURSES.fast, COURSES['less-walk'], ...(state.hasMine ? [COURSES.mine] : [])]
  }, [state.resultMode, state.courseSet, state.hasMine])

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      patch,
      courses,
      search,
      openSheet,
      closeSheet,
      showToast,
      pickPlace,
      removePlace,
      updateSettings,
      retryUnavailable,
      planCourse,
    }),
    [
      state,
      patch,
      courses,
      search,
      openSheet,
      closeSheet,
      showToast,
      pickPlace,
      removePlace,
      updateSettings,
      retryUnavailable,
      planCourse,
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
