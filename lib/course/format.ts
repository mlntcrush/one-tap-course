import { MINUTES_PER_DAY } from './rules'
import type { LegMode, PinMode } from './types'

const twoDigits = (n: number) => String(n).padStart(2, '0')

/** 출발일 0시부터 센 분을 "13:19"로 쓴다. 날짜는 `dayLabel`이 알려 준다. */
export function clockTime(minutes: number): string {
  const minuteOfDay = minutes % MINUTES_PER_DAY
  return `${twoDigits(Math.floor(minuteOfDay / 60))}:${twoDigits(minuteOfDay % 60)}`
}

/** 출발일이 아니면 시각 앞에 붙일 말. PRD RS-8. */
export function dayLabel(minutes: number): string | null {
  const days = Math.floor(minutes / MINUTES_PER_DAY)
  if (days === 0) return null
  return days === 1 ? '다음 날' : `${days}일 뒤`
}

export function fullTime(minutes: number): string {
  return [dayLabel(minutes), clockTime(minutes)].filter(Boolean).join(' ')
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}분`
  if (m === 0) return `${h}시간`
  return `${h}시간 ${m}분`
}

export const LEG_LABEL: Record<LegMode, string> = {
  transit: '대중교통',
  walk: '도보',
  taxi: '택시 권장',
}

export const PIN_LABEL: Record<PinMode, string> = {
  none: '없음',
  first: '처음 고정',
  last: '마지막 고정',
}
