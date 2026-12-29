import { expect, test } from 'vitest'
import { fakePlace, fakeSearch } from './fake-search'
import { displayName, kakaoRefs, resolvePlace, resolvePlaces, type ResolveResult } from './resolve'
import { INITIAL_INPUT } from './edit-input'

const ref = (placeId: string, query: string) => ({ kind: 'kakao', placeId, query }) as const

test('첫 쪽에 있으면 한 번만 찾는다', async () => {
  const { search, calls } = fakeSearch({ 시장: [['1', '2'], ['3']] })
  expect(await resolvePlace(ref('2', '시장'), search)).toEqual({ status: 'found', place: fakePlace('2') })
  expect(calls).toEqual([['시장', 1]])
})

test('첫 쪽에 없으면 3쪽까지 찾는다', async () => {
  const { search, calls } = fakeSearch({ 시장: [['1'], ['2'], ['3']] })
  expect(await resolvePlace(ref('3', '시장'), search)).toMatchObject({ status: 'found' })
  expect(calls).toHaveLength(3)
})

test('이름이 같아도 ID가 다르면 찾지 못한 것이다', async () => {
  const { search, calls } = fakeSearch({ 시장: [['1'], ['2']] })
  expect(await resolvePlace(ref('9', '시장'), search)).toEqual({ status: 'missing' })
  expect(calls).toHaveLength(2)
  expect(await resolvePlace(ref('9', '없는 말'), search)).toEqual({ status: 'missing' })
})

test('검색이 계속 다음 쪽이 있다고 해도 3쪽에서 멈춘다', async () => {
  let calls = 0
  const result = await resolvePlace(ref('9', '시장'), async () => {
    calls += 1
    return { status: 'found', places: [fakePlace('1')], hasMore: true }
  })
  expect(result).toEqual({ status: 'missing' })
  expect(calls).toBe(3)
})

test('도중에 연결이 끊기면 없음이 아니라 연결 안 됨이다', async () => {
  const { search } = fakeSearch({ 시장: [['1'], 'unavailable'] })
  expect(await resolvePlace(ref('9', '시장'), search)).toEqual({ status: 'unavailable' })
})

test('입력에서 카카오 장소만 모은다', () => {
  const settings = { stayMinutes: 60, pin: 'none', hardByTransit: false } as const
  expect(
    kakaoRefs({
      ...INITIAL_INPUT,
      destination: ref('5', '홍대'),
      entries: [{ ...settings, ref: ref('1', '경복궁') }],
    }),
  ).toEqual([ref('5', '홍대'), ref('1', '경복궁')])
  expect(kakaoRefs(INITIAL_INPUT)).toEqual([])
})

test('출발지와 목적지가 같은 장소면 결과는 하나이고, 어느 검색어로든 찾으면 된다', async () => {
  const { search, calls } = fakeSearch({ 새이름: [['1']], 시장: [['2']] })
  const results: [string, ResolveResult['status']][] = []
  await resolvePlaces([ref('1', '옛이름'), ref('1', '새이름'), ref('2', '시장')], search, (id, r) =>
    results.push([id, r.status]),
  )
  expect(results.sort()).toEqual([
    ['1', 'found'],
    ['2', 'found'],
  ])
  expect(calls).toHaveLength(3)
})

test('이름: 확인되면 카카오의 이름, 그 전에는 검색어, 기본 출발지는 서울역', () => {
  const place = fakePlace('1')
  expect(displayName(ref('1', '궁'), { 1: { status: 'found', place } })).toBe(place.name)
  expect(displayName(ref('1', '궁'), { 1: { status: 'missing' } })).toBe('궁')
  expect(displayName(ref('1', '궁'), {})).toBe('궁')
  expect(displayName({ kind: 'default-origin' }, {})).toBe('서울역')
})
