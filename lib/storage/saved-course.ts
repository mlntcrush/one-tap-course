import {
  MAX_PLACES,
  MAX_STAY_MINUTES,
  MIN_STAY_MINUTES,
  MINUTES_PER_DAY,
  STAY_STEP_MINUTES,
} from '../course/rules'
import type { CourseKind } from '../course/trip'
import type { CourseEntry, CourseInput, PinMode, PlaceRef } from '../course/types'
import { hasOverlap } from '../places/edit-input'

/** 저장 형식을 바꾸면 올린다. 버전이 다르면 읽지 않고 처음 상태로 연다. */
export const SAVED_COURSE_VERSION = 1

/**
 * 저장할 글자를 만든다. 정해진 칸만 골라 새로 만들기 때문에
 * 카카오에서 받은 이름, 주소, 좌표가 상태에 섞여도 저장되지 않는다.
 */
export function serializeCourseInput(input: CourseInput): string {
  return JSON.stringify({ version: SAVED_COURSE_VERSION, input: pickInput(input) })
}

/** 저장된 글자를 읽는다. 하나라도 맞지 않으면 null이다. */
export function parseCourseInput(raw: string | null): CourseInput | null {
  return readInput(readSaved(raw))
}

/** 확정한 코스. 순서는 저장하지 않고, 다시 열 때 같은 규칙으로 계산한다(PRD 6.2절, 7.1절). */
export type ConfirmedCourse = { kind: CourseKind; input: CourseInput }

export function serializeConfirmed({ kind, input }: ConfirmedCourse): string {
  return JSON.stringify({ version: SAVED_COURSE_VERSION, kind, input: pickInput(input) })
}

export function parseConfirmed(raw: string | null): ConfirmedCourse | null {
  const saved = readSaved(raw)
  const input = readInput(saved)
  const kind = KINDS.find((k) => k === saved?.kind)
  return kind && input && input.entries.length > 0 ? { kind, input } : null
}

function readSaved(raw: string | null): Record<string, unknown> | null {
  if (raw === null) return null
  try {
    const saved: unknown = JSON.parse(raw)
    return isRecord(saved) && saved.version === SAVED_COURSE_VERSION ? saved : null
  } catch {
    return null
  }
}

function readInput(saved: Record<string, unknown> | null): CourseInput | null {
  if (!saved || !isCourseInput(saved.input)) return null
  const input = pickInput(saved.input)
  return hasOverlap(input) ? null : input
}

function pickInput({ origin, destination, departure, entries }: CourseInput): CourseInput {
  return {
    origin: pickRef(origin),
    destination: destination.kind === 'same-as-origin' ? { kind: 'same-as-origin' } : pickRef(destination),
    departure:
      departure.mode === 'now' ? { mode: 'now' } : { mode: 'set', minuteOfDay: departure.minuteOfDay },
    entries: entries.map(({ ref, stayMinutes, pin, hardByTransit }) => ({
      ref: pickRef(ref),
      stayMinutes,
      pin,
      hardByTransit,
    })),
  }
}

function pickRef<T extends PlaceRef>(ref: T): T
function pickRef(ref: PlaceRef): PlaceRef {
  return ref.kind === 'default-origin'
    ? { kind: 'default-origin' }
    : { kind: 'kakao', placeId: ref.placeId, query: ref.query }
}

const PINS: PinMode[] = ['none', 'first', 'last']
const KINDS: CourseKind[] = ['fast', 'less-walk', 'mine']

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isText = (v: unknown) => typeof v === 'string' && v.trim() !== ''
const isWholeNumber = (v: unknown): v is number => Number.isInteger(v)

function isCourseInput(v: unknown): v is CourseInput {
  return (
    isRecord(v) &&
    isPlaceRef(v.origin) &&
    ((isRecord(v.destination) && v.destination.kind === 'same-as-origin') || isPlaceRef(v.destination)) &&
    isDeparture(v.departure) &&
    Array.isArray(v.entries) &&
    v.entries.length <= MAX_PLACES &&
    v.entries.every(isEntry)
  )
}

function isKakaoRef(v: unknown): v is CourseEntry['ref'] {
  return isRecord(v) && v.kind === 'kakao' && isText(v.placeId) && isText(v.query)
}

function isPlaceRef(v: unknown): v is PlaceRef {
  return isKakaoRef(v) || (isRecord(v) && v.kind === 'default-origin')
}

function isDeparture(v: unknown): v is CourseInput['departure'] {
  if (!isRecord(v)) return false
  if (v.mode === 'now') return true
  return (
    v.mode === 'set' &&
    isWholeNumber(v.minuteOfDay) &&
    v.minuteOfDay >= 0 &&
    v.minuteOfDay < MINUTES_PER_DAY
  )
}

function isEntry(v: unknown): v is CourseEntry {
  return (
    isRecord(v) &&
    isKakaoRef(v.ref) &&
    isWholeNumber(v.stayMinutes) &&
    v.stayMinutes >= MIN_STAY_MINUTES &&
    v.stayMinutes <= MAX_STAY_MINUTES &&
    v.stayMinutes % STAY_STEP_MINUTES === 0 &&
    PINS.includes(v.pin as PinMode) &&
    typeof v.hardByTransit === 'boolean'
  )
}
