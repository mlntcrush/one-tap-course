import type { LegMode } from './types'

type LegLine = {
  stroke: string
  strokeWidth: number
  strokeLinecap: 'round' | 'butt'
  strokeDasharray?: string
}

const SOLID: LegLine = { stroke: 'var(--primary)', strokeWidth: 4, strokeLinecap: 'round' }

/** 이동 구간의 선. 지도와 시간표가 함께 쓴다. 색만으로 나누지 않도록 모양이 모두 다르다. */
export function legLine(mode: LegMode): LegLine {
  if (mode === 'walk') return { ...SOLID, strokeDasharray: '0.1 8' }
  if (mode === 'taxi') {
    return { ...SOLID, stroke: 'var(--caution)', strokeLinecap: 'butt', strokeDasharray: '11 6' }
  }
  return SOLID
}
