import { MAX_STAY_MINUTES, MIN_STAY_MINUTES, STAY_STEP_MINUTES } from '../course/rules'
import type { PinMode } from '../course/types'

// 서버와 브라우저가 함께 쓴다. 키나 지시문을 여기에 두지 않는다.

/** 붙여 넣는 글의 글자 수. PRD AI-5. */
export const MAX_TEXT_LENGTH = 1000
/** AI의 답에서 받는 이름의 수와 길이. PRD 7.4절. */
export const MAX_NAMES = 20
export const MAX_NAME_LENGTH = 50

export type ExtractedPlace = {
  name: string
  /** 글에 없으면 null이다. 화면에서 기본값을 쓴다. */
  stayMinutes: number | null
  pin: PinMode
}

export const isValidText = (text: unknown): text is string =>
  typeof text === 'string' && text.trim() !== '' && text.length <= MAX_TEXT_LENGTH

/** 30분 단위로 반올림하고 30분에서 8시간 사이로 맞춘다. PRD AI-11. */
export function roundStay(minutes: number): number {
  const rounded = Math.round(minutes / STAY_STEP_MINUTES) * STAY_STEP_MINUTES
  return Math.min(Math.max(rounded, MIN_STAY_MINUTES), MAX_STAY_MINUTES)
}

/** AI의 답에서 정해진 것만 골라낸다. 형식이 틀리면 null이다. 이름은 믿지 않고 글자로만 다룬다. */
export function cleanExtraction(answer: unknown): ExtractedPlace[] | null {
  if (!isRecord(answer) || !Array.isArray(answer.places)) return null

  const cleaned: ExtractedPlace[] = []
  for (const item of answer.places) {
    if (cleaned.length === MAX_NAMES) break
    if (!isRecord(item) || typeof item.name !== 'string') continue
    const name = item.name.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim()
    if (name === '' || [...name].length > MAX_NAME_LENGTH) continue
    if (cleaned.some((other) => other.name === name)) continue

    const { stayMinutes, pin } = item
    const pinTaken = cleaned.some((other) => other.pin === pin)
    cleaned.push({
      name,
      stayMinutes:
        typeof stayMinutes === 'number' && Number.isFinite(stayMinutes) && stayMinutes > 0
          ? roundStay(stayMinutes)
          : null,
      pin: (pin === 'first' || pin === 'last') && !pinTaken ? pin : 'none',
    })
  }
  return cleaned
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
