import { afterEach, expect, test, vi } from 'vitest'
import { handleExtract } from './handle-extract'
import type { ExtractedPlace } from './schema'

const FOUND: ExtractedPlace[] = [{ name: '경복궁', stayMinutes: null, pin: 'none' }]
const post = (body: unknown) =>
  new Request('https://example.com/api/extract-places', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
const answering = (places: ExtractedPlace[] | null) => vi.fn(async (_text: string) => places)

afterEach(() => void vi.restoreAllMocks())

test('찾은 장소를 돌려준다', async () => {
  const extract = answering(FOUND)
  const response = await handleExtract(post({ text: '경복궁 가자' }), extract)
  expect([response.status, await response.json()]).toEqual([200, { places: FOUND }])
  expect(extract).toHaveBeenCalledWith('경복궁 가자')
})

test.each([
  ['1,001자', { text: '가'.repeat(1001) }],
  ['빈 글', { text: '  ' }],
  ['글 없음', {}],
  ['글이 아님', { text: 3 }],
  ['null', null],
  ['JSON이 아님', '{깨짐'],
])('%s: AI를 부르지 않고 거절한다', async (_label, body) => {
  const extract = answering(FOUND)
  expect((await handleExtract(post(body), extract)).status).toBe(400)
  expect(extract).not.toHaveBeenCalled()
})

test('키가 없거나 AI가 답하지 못하면 503', async () => {
  expect((await handleExtract(post({ text: '글' }), null)).status).toBe(503)
  expect((await handleExtract(post({ text: '글' }), answering(null))).status).toBe(503)
})

test('실패해도 붙여 넣은 글을 답이나 기록에 남기지 않는다', async () => {
  const logs = (['log', 'info', 'warn', 'error'] as const).map((m) => vi.spyOn(console, m))
  for (const extract of [null, answering(null)]) {
    const response = await handleExtract(post({ text: '비밀 이야기' }), extract)
    expect(await response.text()).not.toContain('비밀')
  }
  for (const log of logs) expect(log).not.toHaveBeenCalled()
})
