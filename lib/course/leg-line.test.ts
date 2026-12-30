import { expect, test } from 'vitest'
import { legLine } from './leg-line'

test('색을 못 알아봐도 구분되게 이동 수단마다 선의 모양이 다르다', () => {
  const shapes = (['transit', 'walk', 'taxi'] as const).map((mode) => legLine(mode).strokeDasharray ?? '실선')
  expect(new Set(shapes).size).toBe(3)
  expect(legLine('transit').strokeDasharray).toBeUndefined()
})

test('택시만 주황이다', () => {
  expect(legLine('taxi').stroke).toBe('var(--caution)')
  expect(legLine('transit').stroke).toBe('var(--primary)')
  expect(legLine('walk').stroke).toBe('var(--primary)')
})
