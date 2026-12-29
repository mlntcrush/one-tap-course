import { afterEach, expect, test, vi } from 'vitest'
import type { Turn } from './call-limit'
import { handleExtract } from './handle-extract'
import type { ExtractedPlace } from './schema'

const FOUND: ExtractedPlace[] = [{ name: '경복궁', stayMinutes: null, pin: 'none' }]
const post = (body: unknown, headers = {}) =>
  new Request('https://example.com/api/extract-places', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers,
  })
const tools = (turn: Turn = 'allowed', places: ExtractedPlace[] | null = FOUND) => ({
  takeTurn: vi.fn(async (_ip: string) => turn),
  extract: vi.fn(async (_text: string) => places),
})

afterEach(() => void vi.restoreAllMocks())

test('찾은 장소를 돌려주고, 접속 IP로 센다', async () => {
  const t = tools()
  const response = await handleExtract(post({ text: '경복궁 가자' }, { 'x-forwarded-for': '1.1.1.1, 2.2.2.2' }), t)
  expect([response.status, await response.json()]).toEqual([200, { places: FOUND }])
  expect(t.takeTurn).toHaveBeenCalledWith('1.1.1.1')
  expect(t.extract).toHaveBeenCalledWith('경복궁 가자')
})

test.each([
  ['1,001자', { text: '가'.repeat(1001) }],
  ['빈 글', { text: '  ' }],
  ['글 없음', {}],
  ['글이 아님', { text: 3 }],
  ['null', null],
  ['JSON이 아님', '{깨짐'],
])('%s: 세지도 부르지도 않고 거절한다', async (_label, body) => {
  const t = tools()
  expect((await handleExtract(post(body), t)).status).toBe(400)
  expect(t.takeTurn).not.toHaveBeenCalled()
  expect(t.extract).not.toHaveBeenCalled()
})

test.each([
  ['limited', 429],
  ['unknown', 503],
] as const)('횟수가 %s이면 AI를 부르지 않고 %s', async (turn, status) => {
  const t = tools(turn)
  expect((await handleExtract(post({ text: '글' }), t)).status).toBe(status)
  expect(t.extract).not.toHaveBeenCalled()
})

test('환경 설정이 없거나 AI가 답하지 못하면 503', async () => {
  expect((await handleExtract(post({ text: '글' }), null)).status).toBe(503)
  expect((await handleExtract(post({ text: '글' }), tools('allowed', null))).status).toBe(503)
})

test('실패해도 붙여 넣은 글을 답이나 기록에 남기지 않는다', async () => {
  const logs = (['log', 'info', 'warn', 'error'] as const).map((m) => vi.spyOn(console, m))
  for (const t of [null, tools('limited'), tools('allowed', null)]) {
    const response = await handleExtract(post({ text: '비밀 이야기' }), t)
    expect(await response.text()).not.toContain('비밀')
  }
  for (const log of logs) expect(log).not.toHaveBeenCalled()
})
