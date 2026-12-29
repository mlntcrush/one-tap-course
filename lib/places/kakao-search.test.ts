import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { KakaoServices } from './kakao-loader'
import { createKakaoSearch } from './kakao-search'

type Callback = (result: unknown, status: unknown, pagination?: unknown) => void

const item = (id: string, over = {}) => ({
  id,
  place_name: `이름${id}`,
  address_name: `지번${id}`,
  road_address_name: `도로명${id}`,
  x: '127.1',
  y: '37.5',
  ...over,
})

function setup(answer: (cb: Callback) => void) {
  const keywordSearch = vi.fn((_q: string, cb: Callback, _options: object) => answer(cb))
  const services = {
    Status: { OK: 'OK', ZERO_RESULT: 'ZERO_RESULT', ERROR: 'ERROR' },
    Places: class {
      keywordSearch = keywordSearch
    },
  } as unknown as KakaoServices
  return { keywordSearch, search: createKakaoSearch(async () => services, 1000) }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

test('찾은 장소의 위도와 경도를 숫자로 바꾸고 도로명 주소를 쓴다', async () => {
  const { search, keywordSearch } = setup((cb) => cb([item('1')], 'OK', { hasNextPage: true }))
  expect(await search('경복궁', 2)).toEqual({
    status: 'found',
    places: [{ placeId: '1', name: '이름1', address: '도로명1', lat: 37.5, lng: 127.1 }],
    hasMore: true,
  })
  expect(keywordSearch.mock.calls[0][0]).toBe('경복궁')
  expect(keywordSearch.mock.calls[0][2]).toEqual({ page: 2, size: 15 })
})

test('도로명 주소가 없으면 지번 주소를 쓴다', async () => {
  const { search } = setup((cb) =>
    cb([item('1', { road_address_name: '' })], 'OK', { hasNextPage: false }),
  )
  expect(await search('산', 1)).toMatchObject({ places: [{ address: '지번1' }], hasMore: false })
})

test('3쪽에서는 다음 쪽이 있다고 해도 멈춘다', async () => {
  const { search } = setup((cb) => cb([item('1')], 'OK', { hasNextPage: true }))
  expect(await search('시장', 3)).toMatchObject({ hasMore: false })
})

test('ZERO_RESULT는 없음이다', async () => {
  const { search } = setup((cb) => cb([], 'ZERO_RESULT', { hasNextPage: false }))
  expect(await search('경복굵', 1)).toEqual({ status: 'none' })
})

test.each([
  ['ERROR', [[], 'ERROR']],
  // 2026-12-29에 실제 SDK에서 연결을 끊었을 때 온 모양. 상태가 비어 있다.
  ['빈 상태', ['ERROR', undefined]],
])('%s는 연결 안 됨이다', async (_name, args) => {
  const { search } = setup((cb) => cb(args[0], args[1]))
  expect(await search('경복궁', 1)).toEqual({ status: 'unavailable' })
})

test('답이 오지 않으면 시간 초과로 연결 안 됨이다', async () => {
  const { search } = setup(() => {})
  const result = search('경복궁', 1)
  await vi.advanceTimersByTimeAsync(1000)
  expect(await result).toEqual({ status: 'unavailable' })
})

test('SDK를 불러오지 못해도 연결 안 됨이다', async () => {
  const search = createKakaoSearch(() => Promise.reject(new Error('실패')), 1000)
  expect(await search('경복궁', 1)).toEqual({ status: 'unavailable' })
})
