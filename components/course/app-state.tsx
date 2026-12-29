'use client'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import {
  COURSES,
  DEFAULT_ORIGIN,
  DEFAULT_STAY,
  MAX_PLACES,
  SAME_AS_ORIGIN,
  SHARE_FIXED_DEPARTURE,
  SHARE_PATH,
  type Course,
  type CourseId,
  type PinMode,
  type PlaceEntry,
} from '@/lib/mock-data'

export type Departure = { mode: 'now' } | { mode: 'set'; hour: number; minute: number }

export type SearchTarget = 'place' | 'origin' | 'destination'

export type Sheet =
  | { type: 'search'; target: SearchTarget; query?: string }
  | { type: 'place-settings'; entryId: string; pin?: PinMode }
  | { type: 'departure' }
  | { type: 'paste'; loading?: boolean }
  | { type: 'ai-result'; variant: 'default' | 'ambiguous' | 'empty' }
  | { type: 'ai-unavailable' }
  | { type: 'segment'; courseId: CourseId; legIndex: number }
  | { type: 'reorder' }
  | { type: 'share-fail' }
  | { type: 'visited' }
  | { type: 'no-location' }

export type SheetType = Sheet['type']

export type AppState = {
  screen: 'input' | 'result' | 'broken'
  origin: string
  destination: string
  departure: Departure
  places: PlaceEntry[]
  pasteText: string
  resultMode: 'normal' | 'shared' | 'replanned'
  courseSet: 'day' | 'night'
  hasMine: boolean
  activeCourse: CourseId
  sheet: Sheet | null
  toast: { message: string; key: number } | null
}

export const INITIAL_STATE: AppState = {
  screen: 'input',
  origin: DEFAULT_ORIGIN,
  destination: SAME_AS_ORIGIN,
  departure: { mode: 'now' },
  places: [],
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
  replace: (s: AppState) => void
  courses: Course[]
  openSheet: (sheet: Sheet) => void
  closeSheet: () => void
  showToast: (message: string) => void
  addPlace: (placeId: string, stayMinutes?: number, pin?: PinMode) => void
  removePlace: (entryId: string) => void
  updateEntry: (entryId: string, stayMinutes: number, pin: PinMode) => void
  planCourse: () => void
  share: () => Promise<void>
  shareUrl: () => string
}

const AppContext = createContext<AppContextValue | null>(null)

let entrySeq = 100

export function AppProvider({
  initial,
  children,
}: {
  initial?: Partial<AppState>
  children: React.ReactNode
}) {
  const [state, setState] = useState<AppState>({ ...INITIAL_STATE, ...initial })

  const patch = useCallback((p: Patch) => {
    setState((s) => ({ ...s, ...(typeof p === 'function' ? p(s) : p) }))
  }, [])

  const replace = useCallback((s: AppState) => setState(s), [])

  const openSheet = useCallback((sheet: Sheet) => patch({ sheet }), [patch])
  const closeSheet = useCallback(() => patch({ sheet: null }), [patch])

  const showToast = useCallback(
    (message: string) => patch({ toast: { message, key: Date.now() } }),
    [patch],
  )

  const addPlace = useCallback(
    (placeId: string, stayMinutes = DEFAULT_STAY, pin: PinMode = 'none') =>
      patch((s) => {
        if (s.places.length >= MAX_PLACES) return {}
        if (s.places.some((e) => e.placeId === placeId)) return {}
        const places = pin === 'none' ? s.places : s.places.map((e) => (e.pin === pin ? { ...e, pin: 'none' as PinMode } : e))
        entrySeq += 1
        return { places: [...places, { id: `n${entrySeq}`, placeId, stayMinutes, pin }] }
      }),
    [patch],
  )

  const removePlace = useCallback(
    (entryId: string) => patch((s) => ({ places: s.places.filter((e) => e.id !== entryId) })),
    [patch],
  )

  const updateEntry = useCallback(
    (entryId: string, stayMinutes: number, pin: PinMode) =>
      patch((s) => ({
        places: s.places.map((e) => {
          if (e.id === entryId) return { ...e, stayMinutes, pin }
          if (pin !== 'none' && e.pin === pin) return { ...e, pin: 'none' }
          return e
        }),
      })),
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

  const shareUrl = useCallback(() => {
    const origin = typeof window === 'undefined' ? '' : window.location.origin
    return `${origin}${SHARE_PATH}`
  }, [])

  const share = useCallback(async () => {
    const wasNow = state.departure.mode === 'now'
    try {
      if (!navigator.clipboard) throw new Error('clipboard unavailable')
      await navigator.clipboard.writeText(shareUrl())
      showToast(
        wasNow
          ? `링크를 복사했어요. 단톡방에 붙여 넣어 주세요\n출발 시각을 ${SHARE_FIXED_DEPARTURE}으로 고정했어요`
          : '링크를 복사했어요. 단톡방에 붙여 넣어 주세요',
      )
    } catch {
      openSheet({ type: 'share-fail' })
    }
  }, [state.departure.mode, shareUrl, showToast, openSheet])

  const courses = useMemo<Course[]>(() => {
    if (state.resultMode === 'replanned') return [COURSES.replanned]
    if (state.courseSet === 'night') return [COURSES.night]
    return [COURSES.fast, COURSES['less-walk'], ...(state.hasMine ? [COURSES.mine] : [])]
  }, [state.resultMode, state.courseSet, state.hasMine])

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      patch,
      replace,
      courses,
      openSheet,
      closeSheet,
      showToast,
      addPlace,
      removePlace,
      updateEntry,
      planCourse,
      share,
      shareUrl,
    }),
    [state, patch, replace, courses, openSheet, closeSheet, showToast, addPlace, removePlace, updateEntry, planCourse, share, shareUrl],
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
