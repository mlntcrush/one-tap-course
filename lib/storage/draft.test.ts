import { expect, test } from 'vitest'
import { INITIAL_INPUT, putPlace, updateEntry } from '../places/edit-input'
import { fakePlace, fakeSearch } from '../places/fake-search'
import { kakaoRefs, resolvePlaces, type PlaceStatus } from '../places/resolve'
import { loadDraft, saveDraft } from './draft'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    dump: () => [...data].flat().join('\n'),
  }
}

test('검색해서 넣고 저장하면 다시 찾을 수 있고, 저장소에 카카오의 이름, 주소, 좌표가 없다 (IN-19)', async () => {
  const storage = memoryStorage()
  const { search } = fakeSearch({ 궁: [['1', '2']], 역: [['3']] })
  const places: Record<string, PlaceStatus> = {}

  let input = INITIAL_INPUT
  for (const [target, query] of [['add', '궁'], ['origin', '역']] as const) {
    const result = await search(query, 1)
    if (result.status !== 'found') throw new Error('가짜 검색이 잘못됐다')
    const place = result.places[0]
    // 실수로 장소 정보를 함께 넘겨도 저장되지 않아야 한다
    input = putPlace(input, { kind: target }, { kind: 'kakao', query, ...place })
    places[place.placeId] = { status: 'found', place }
  }
  input = updateEntry(input, '1', { stayMinutes: 120, pin: 'last', hardByTransit: true })
  saveDraft(input, storage)

  const saved = storage.dump()
  const kakao = fakePlace('1')
  for (const secret of ['카카오이름', '카카오주소', String(kakao.lat), String(kakao.lng)]) {
    expect(saved).not.toContain(secret)
  }

  const loaded = loadDraft(storage)!
  expect(loaded.entries).toEqual([
    { ref: { kind: 'kakao', placeId: '1', query: '궁' }, stayMinutes: 120, pin: 'last', hardByTransit: true },
  ])
  const again: Record<string, PlaceStatus> = {}
  await resolvePlaces(kakaoRefs(loaded), search, (id, result) => (again[id] = result))
  expect(again).toEqual(places)
})

test('저장한 것이 없거나 깨졌으면 null이다', () => {
  const storage = memoryStorage()
  expect(loadDraft(storage)).toBeNull()
  saveDraft(INITIAL_INPUT, storage)
  expect(loadDraft(storage)).toEqual(INITIAL_INPUT)
  storage.setItem(storage.dump().split('\n')[0], '{깨짐')
  expect(loadDraft(storage)).toBeNull()
})

test('저장소를 쓸 수 없어도 오류를 내지 않는다', () => {
  const broken = {
    getItem: () => {
      throw new Error('막힘')
    },
    setItem: () => {
      throw new Error('가득 참')
    },
  }
  expect(loadDraft(broken)).toBeNull()
  expect(() => saveDraft(INITIAL_INPUT, broken)).not.toThrow()
  expect(loadDraft(null)).toBeNull()
  expect(() => saveDraft(INITIAL_INPUT, null)).not.toThrow()
})
