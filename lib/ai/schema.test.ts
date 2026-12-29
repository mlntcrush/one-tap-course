import { expect, test } from 'vitest'
import { cleanExtraction, isValidText, roundStay } from './schema'

const place = (name: unknown, over = {}) => ({ name, stayMinutes: null, pin: 'none', ...over })

test.each([
  ['', false],
  [' \n ', false],
  ['가', true],
  ['가'.repeat(1000), true],
  ['가'.repeat(1001), false],
  [undefined, false],
  [['글'], false],
])('글 검사 %#', (text, valid) => expect(isValidText(text)).toBe(valid))

test.each([
  [1, 30],
  [44, 30],
  [45, 60],
  [90, 90],
  [100, 90],
  [481, 480],
  [6000, 480],
])('머무는 시간 %s분은 %s분', (from, to) => expect(roundStay(from)).toBe(to))

test.each([null, 'x', [], {}, { places: 'x' }, { places: null }])('형식이 틀리면 null: %j', (answer) =>
  expect(cleanExtraction(answer)).toBeNull(),
)

test('찾은 곳이 없는 것은 틀린 형식이 아니다', () => expect(cleanExtraction({ places: [] })).toEqual([]))

test('정해진 칸만 남기고 값을 맞춘다', () => {
  const answer = {
    note: '무시할 말',
    places: [
      place('  경복궁\n', { url: 'https://example.com' }),
      place('익선동', { stayMinutes: 100 }),
      place('남산타워', { stayMinutes: '많이', pin: 'last' }),
      place('명동', { stayMinutes: -5, pin: 'middle' }),
    ],
  }
  expect(cleanExtraction(answer)).toEqual([
    { name: '경복궁', stayMinutes: null, pin: 'none' },
    { name: '익선동', stayMinutes: 90, pin: 'none' },
    { name: '남산타워', stayMinutes: null, pin: 'last' },
    { name: '명동', stayMinutes: null, pin: 'none' },
  ])
})

test('이름은 20개, 하나에 50자까지만 받는다', () => {
  const many = Array.from({ length: 21 }, (_, i) => place(`장소${i}`))
  expect(cleanExtraction({ places: many })).toHaveLength(20)
  const long = [place('가'.repeat(51)), place('나'.repeat(50)), place(''), place(3), null]
  expect(cleanExtraction({ places: long })?.map((p) => p.name)).toEqual(['나'.repeat(50)])
})

test('같은 이름은 한 번만, 같은 고정은 먼저 나온 곳에만 둔다', () => {
  const places = [place('가', { pin: 'last' }), place('가'), place('나', { pin: 'last' }), place('다', { pin: 'first' })]
  expect(cleanExtraction({ places })?.map((p) => [p.name, p.pin])).toEqual([
    ['가', 'last'],
    ['나', 'none'],
    ['다', 'first'],
  ])
})
