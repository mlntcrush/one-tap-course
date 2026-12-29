import { expect, test } from 'vitest'
import { clockTime, dayLabel, formatDuration, fullTime } from './format'

test.each([
  [0, null, '00:00'],
  [13 * 60 + 5, null, '13:05'],
  [1439, null, '23:59'],
  [1440, '다음 날', '00:00'],
  [2879, '다음 날', '23:59'],
  [2880, '2일 뒤', '00:00'],
  [3 * 1440 + 61, '3일 뒤', '01:01'],
])('%s분은 %s %s', (minutes, day, clock) => {
  expect(dayLabel(minutes)).toBe(day)
  expect(clockTime(minutes)).toBe(clock)
  expect(fullTime(minutes)).toBe(day ? `${day} ${clock}` : clock)
})

test.each([
  [0, '0분'],
  [59, '59분'],
  [60, '1시간'],
  [77, '1시간 17분'],
])('%s분 걸리면 %s', (minutes, text) => expect(formatDuration(minutes)).toBe(text))
