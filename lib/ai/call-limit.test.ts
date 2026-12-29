import { expect, test } from 'vitest'
import { MAX_CALLS_PER_DAY, MAX_CALLS_PER_USER, takeTurn } from './call-limit'

const store = { url: 'https://counter.example/', token: 'store-token' }

/** 메모리에 세는 가짜 Upstash */
function fakeUpstash() {
  const counts = new Map<string, number>()
  const sent: string[] = []
  const fetchFn = (async (url: string, init: RequestInit) => {
    sent.push(`${url} ${init.body}`)
    const [[, key]] = JSON.parse(init.body as string)
    counts.set(key, (counts.get(key) ?? 0) + 1)
    return Response.json([{ result: counts.get(key) }, { result: 1 }])
  }) as unknown as typeof fetch
  return { counts, sent, fetchFn }
}
const NOON = new Date('2026-12-30T12:00:00+09:00')

test('사용자별 제한에 걸리고, 다른 사용자는 쓸 수 있다', async () => {
  const { fetchFn, counts } = fakeUpstash()
  for (let i = 0; i < MAX_CALLS_PER_USER; i++) {
    expect(await takeTurn('1.1.1.1', store, NOON, fetchFn)).toBe('allowed')
  }
  expect(await takeTurn('1.1.1.1', store, NOON, fetchFn)).toBe('limited')
  expect(await takeTurn('2.2.2.2', store, NOON, fetchFn)).toBe('allowed')
  // 걸린 호출은 전체 횟수를 쓰지 않는다
  expect(counts.get('ai:2026-12-30:all')).toBe(MAX_CALLS_PER_USER + 1)
})

test('하루 전체 제한에 걸린다', async () => {
  const { fetchFn } = fakeUpstash()
  for (let i = 0; i < MAX_CALLS_PER_DAY; i++) {
    expect(await takeTurn(`10.0.0.${i}`, store, NOON, fetchFn)).toBe('allowed')
  }
  expect(await takeTurn('9.9.9.9', store, NOON, fetchFn)).toBe('limited')
})

test('한국 시각으로 날이 바뀌면 새로 센다', async () => {
  const { fetchFn, counts } = fakeUpstash()
  await takeTurn('1.1.1.1', store, new Date('2026-12-30T23:59:59+09:00'), fetchFn)
  await takeTurn('1.1.1.1', store, new Date('2026-12-31T00:00:00+09:00'), fetchFn)
  expect([counts.get('ai:2026-12-30:all'), counts.get('ai:2026-12-31:all')]).toEqual([1, 1])
})

test('IP를 그대로 보내지 않는다', async () => {
  const { fetchFn, sent } = fakeUpstash()
  await takeTurn('203.0.113.7', store, NOON, fetchFn)
  expect(sent.join()).not.toContain('203.0.113.7')
  expect(sent[0]).toContain('https://counter.example/pipeline')
})

test.each([
  ['거절', async () => Response.json({ error: 'WRONGPASS' }, { status: 401 })],
  ['명령 오류', async () => Response.json([{ error: 'ERR' }, { error: 'ERR' }])],
  ['연결 안 됨', async () => Promise.reject(new Error('끊김'))],
])('셀 수 없으면 허용하지 않는다: %s', async (_label, fetchFn) => {
  expect(await takeTurn('1.1.1.1', store, NOON, fetchFn as unknown as typeof fetch)).toBe('unknown')
})
