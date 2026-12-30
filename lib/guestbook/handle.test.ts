import { afterEach, expect, test, vi } from 'vitest'
import type { GuestbookEntry } from './entry'
import { handleAdd, handleList } from './handle'

const ENTRY: GuestbookEntry = { id: 1, message: '잘 썼어요', createdAt: '2026-12-30T06:10:00.000Z' }
const working = () => ({
  list: vi.fn(async () => [ENTRY]),
  add: vi.fn(async (message: string) => ({ ...ENTRY, message })),
})
const SECRET = 'postgresql://user:password@host/db'
const broken = () => {
  const fail = async () => {
    throw new Error(`연결 실패 ${SECRET}`)
  }
  return { list: vi.fn(fail), add: vi.fn(fail) }
}
const post = (body: unknown) =>
  new Request('https://example.com/api/guestbook', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

afterEach(() => void vi.restoreAllMocks())

test('남긴 글을 돌려준다', async () => {
  const response = await handleList(working())
  expect([response.status, await response.json()]).toEqual([200, { entries: [ENTRY] }])
})

test('정리한 글을 저장하고 돌려준다', async () => {
  const store = working()
  const response = await handleAdd(post({ message: '  반가워요 ' }), store)
  expect([response.status, await response.json()]).toEqual([201, { entry: { ...ENTRY, message: '반가워요' } }])
  expect(store.add).toHaveBeenCalledWith('반가워요')
})

test.each([
  ['201자', { message: '가'.repeat(201) }],
  ['빈 글', { message: '  ' }],
  ['글 없음', {}],
  ['글이 아님', { message: 3 }],
  ['null', null],
  ['JSON이 아님', '{깨짐'],
])('%s: 저장하지 않고 거절한다', async (_label, body) => {
  const store = working()
  expect((await handleAdd(post(body), store)).status).toBe(400)
  expect(store.add).not.toHaveBeenCalled()
})

test('아주 큰 요청은 읽지 않고 거절한다', async () => {
  const request = post({ message: '글' })
  request.headers.set('content-length', '1000000')
  const read = vi.spyOn(request, 'json')
  expect((await handleAdd(request, working())).status).toBe(400)
  expect(read).not.toHaveBeenCalled()
})

test('DB가 없으면 503', async () => {
  expect((await handleList(null)).status).toBe(503)
  expect((await handleAdd(post({ message: '글' }), null)).status).toBe(503)
})

test('DB가 멈추면 503이고, 접속 주소와 글을 답이나 기록에 남기지 않는다', async () => {
  const logs = (['log', 'info', 'warn', 'error'] as const).map((m) => vi.spyOn(console, m))
  for (const response of [await handleList(broken()), await handleAdd(post({ message: '비밀 이야기' }), broken())]) {
    expect(response.status).toBe(503)
    expect(await response.text()).not.toMatch(/postgresql|비밀/)
  }
  for (const log of logs) expect(log).not.toHaveBeenCalled()
})
