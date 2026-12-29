import { afterEach, expect, test, vi } from 'vitest'
import { requestExtraction, WAIT_MS } from './request-extraction'

const reply = (body: unknown, status = 200) =>
  (async () => Response.json(body, { status })) as unknown as typeof fetch

afterEach(() => void vi.useRealTimers())

test('답을 한 번 더 정리해서 돌려준다', async () => {
  const body = { places: [{ name: '경복궁', stayMinutes: 61, pin: 'none', extra: 1 }] }
  expect(await requestExtraction('글', reply(body))).toEqual([{ name: '경복궁', stayMinutes: 60, pin: 'none' }])
})

test.each([400, 429, 503])('%s이면 null이다', async (status) => {
  expect(await requestExtraction('글', reply({ places: null }, status))).toBeNull()
})

test('기다리는 시간은 15초다', async () => {
  const timeout = vi.spyOn(AbortSignal, 'timeout')
  await requestExtraction('글', reply({ places: [] }))
  expect(timeout).toHaveBeenCalledWith(WAIT_MS)
  expect(WAIT_MS).toBe(15_000)
})
