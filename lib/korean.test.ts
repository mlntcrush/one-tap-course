import { expect, test } from 'vitest'
import { withRo } from './korean'

test.each([
  ['익선동', '익선동으로'],
  ['남산서울타워', '남산서울타워로'],
  ['코엑스몰', '코엑스몰로'],
  ['교보문고 본점', '교보문고 본점으로'],
  ['CGV', 'CGV(으)로'],
])('%s', (name, expected) => {
  expect(withRo(name)).toBe(expected)
})
