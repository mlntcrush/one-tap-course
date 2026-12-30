import { expect, test } from 'vitest'
import { cleanEntries, cleanMessage, MAX_MESSAGE_LENGTH, writtenAt } from './entry'

test.each([
  ['글이 아님', 3],
  ['없음', undefined],
  ['빈 글', ''],
  ['빈칸만', ' \n\t '],
  ['201자', '가'.repeat(MAX_MESSAGE_LENGTH + 1)],
])('%s은 받지 않는다', (_label, value) => {
  expect(cleanMessage(value)).toBeNull()
})

test('200자까지 받고, 앞뒤 빈칸은 세지 않는다', () => {
  const message = '가'.repeat(200)
  expect(MAX_MESSAGE_LENGTH).toBe(200)
  expect(cleanMessage(`  ${message}\n`)).toBe(message)
})

test('줄바꿈은 남기고, 이어진 빈 줄은 하나로 줄인다', () => {
  expect(cleanMessage('첫 줄\n둘째 줄')).toBe('첫 줄\n둘째 줄')
  expect(cleanMessage('위\r\n\r\n \r\n\r\n아래')).toBe('위\n\n아래')
})

test('남긴 시각은 보는 곳과 상관없이 한국 시각이다', () => {
  expect(writtenAt('2026-12-30T06:10:00.000Z')).toBe('12월 30일 15:10')
  expect(writtenAt('2026-12-30T15:05:00.000Z')).toBe('12월 31일 00:05')
})

test('서버의 답에서 형식이 맞는 글만 쓴다', () => {
  const good = { id: 1, message: '안녕', createdAt: '2026-12-30T06:10:00.000Z' }
  const bad = [null, { id: '1', message: '글', createdAt: good.createdAt }, { ...good, createdAt: '어제' }, { id: 2 }]
  expect(cleanEntries({ entries: [good, ...bad] })).toEqual([good])
  for (const body of [null, {}, { entries: '글' }]) expect(cleanEntries(body)).toBeNull()
})
