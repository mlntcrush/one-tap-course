import { expect, test, vi } from 'vitest'
import { fetchEntries, postEntry, WAIT_MS } from './request'

const ENTRY = { id: 1, message: '안녕', createdAt: '2026-12-30T06:10:00.000Z' }
const reply = (body: unknown, status = 200) =>
  vi.fn(async () => Response.json(body, { status })) as unknown as typeof fetch
const offline = (async () => {
  throw new TypeError('연결 안 됨')
}) as unknown as typeof fetch

test('글 목록을 받는다', async () => {
  expect(await fetchEntries(reply({ entries: [ENTRY] }))).toEqual([ENTRY])
})

test('목록을 못 받으면 null이다', async () => {
  for (const fetchFn of [reply({}, 503), reply({ entries: 3 }), offline]) expect(await fetchEntries(fetchFn)).toBeNull()
})

test('글을 남기면 저장된 글을 받는다', async () => {
  const fetchFn = reply({ entry: ENTRY }, 201)
  expect(await postEntry('안녕', fetchFn)).toEqual({ status: 'saved', entry: ENTRY })
  expect(fetchFn).toHaveBeenCalledWith(
    '/api/guestbook',
    expect.objectContaining({ method: 'POST', body: JSON.stringify({ message: '안녕' }) }),
  )
})

test.each([403, 429])('%s이면 너무 자주 남긴 것이다', async (status) => {
  expect(await postEntry('글', reply({}, status))).toEqual({ status: 'limited' })
})

test('그 밖의 거절, 깨진 답, 연결 안 됨은 실패다', async () => {
  for (const fetchFn of [reply({}, 400), reply({}, 503), reply({ entry: 3 }, 201), offline]) {
    expect(await postEntry('글', fetchFn)).toEqual({ status: 'failed' })
  }
})

test('기다리는 시간은 10초다', async () => {
  const timeout = vi.spyOn(AbortSignal, 'timeout')
  await fetchEntries(reply({ entries: [] }))
  await postEntry('글', reply({ entry: ENTRY }, 201))
  expect(timeout.mock.calls).toEqual([[WAIT_MS], [WAIT_MS]])
  expect(WAIT_MS).toBe(10_000)
})
