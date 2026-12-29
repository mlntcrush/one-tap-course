import { describe, expect, test } from 'vitest'
import type { CourseInput, PinMode } from '../course/types'
import { INITIAL_INPUT, putPlace, updateEntry } from '../places/edit-input'
import { fakePlace } from '../places/fake-search'
import type { FoundPlace, PlaceSearch } from '../places/search'
import { addRows, findMoreSameNames, matchPlaces, rowNotes, selectionOf, takenForRow, type AiRow } from './candidates'
import type { ExtractedPlace } from './schema'

const SEOUL = { lat: 37.57, lng: 126.98 }
const JEJU = { lat: 33.36, lng: 126.53 }
const at = (placeId: string, name: string, point = SEOUL): FoundPlace => fakePlace(placeId, { name, ...point })

const KAKAO: Record<string, FoundPlace[][]> = {
  경복궁: [[at('1', '경복궁'), at('2', '경복궁역')]],
  익선동: [[at('3', '익선동한옥거리')]],
  남산타워: [[at('4', 'YTN서울타워')]],
  서울타워: [[at('4', 'YTN서울타워')]],
  한라산: [[at('5', '한라산', JEJU)]],
  중앙시장: [
    [at('6', '중앙시장'), at('7', '중앙시장'), at('8', '중앙시장역')],
    [at('7', '중앙시장'), at('9', '중앙시장')],
  ],
}
const search: PlaceSearch = async (query, page) => {
  const places = KAKAO[query]?.[page - 1]
  return places ? { status: 'found', places, hasMore: page < KAKAO[query].length } : { status: 'none' }
}
const say = (name: string, stayMinutes: number | null = null, pin: PinMode = 'none'): ExtractedPlace => ({
  name,
  stayMinutes,
  pin,
})
const inputWith = (...ids: string[]): CourseInput =>
  ids.reduce((i, id) => putPlace(i, { kind: 'add' }, { kind: 'kakao', placeId: id, query: id }), INITIAL_INPUT)
const match = async (extracted: ExtractedPlace[], input = INITIAL_INPUT, entryPlaces: FoundPlace[] = []) =>
  (await matchPlaces(extracted, search, input, entryPlaces))!
const summary = (rows: AiRow[]) => rows.map((r) => [r.choice?.place.name ?? null, r.checked])

describe('카카오에서 찾기', () => {
  test('화면기획서 A-4의 예시 글: 세 곳을 고르고, 한라산은 멀리 있어 체크를 푼다', async () => {
    const { rows, unmatched } = await match([
      say('경복궁'),
      say('익선동', 90),
      say('남산타워', null, 'last'),
      say('한라산'),
    ])
    expect(summary(rows)).toEqual([
      ['경복궁', true],
      ['익선동한옥거리', true],
      ['YTN서울타워', true],
      ['한라산', false],
    ])
    expect(rowNotes(rows, INITIAL_INPUT, []).get(3)).toEqual({ taken: false, far: true })
    expect(unmatched).toEqual([])
  })

  test('찾지 못한 이름은 따로 알린다', async () => {
    const { rows, unmatched } = await match([say('경복궁'), say('지난번 그 카페')])
    expect(rows).toHaveLength(1)
    expect(unmatched).toEqual(['지난번 그 카페'])
  })

  test('이미 넣은 곳은 체크할 수 없다', async () => {
    const input = inputWith('1')
    const { rows } = await match([say('경복궁'), say('익선동')], input, [at('1', '경복궁')])
    expect(summary(rows)).toEqual([['경복궁', false], ['익선동한옥거리', true]])
    const forced = rows.map((r) => ({ ...r, checked: true }))
    expect(selectionOf(forced, input).selected.map((r) => r.name)).toEqual(['익선동'])
  })

  test('다른 이름으로 같은 곳을 말하면 한 줄로 합친다', async () => {
    const { rows } = await match([say('남산타워'), say('서울타워', 120, 'last')])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ name: '남산타워', stayMinutes: 120, pin: 'last' })
  })

  test('카카오에 연결되지 않으면 null이다. 찾지 못한 것과 섞지 않는다', async () => {
    const offline: PlaceSearch = async (query) =>
      query === '익선동' ? { status: 'unavailable' } : search(query, 1)
    expect(await matchPlaces([say('경복궁'), say('익선동')], offline, INITIAL_INPUT, [])).toBeNull()
  })
})

describe('이름이 똑같은 곳', () => {
  test('고를 때까지 넣을 수 없고, 체크를 풀면 나머지는 넣을 수 있다', async () => {
    const { rows } = await match([say('경복궁'), say('중앙시장')])
    expect(rows[1].choice).toBeNull()
    expect(rows[1].sameNames.map((p) => p.placeId)).toEqual(['6', '7'])
    expect(selectionOf(rows, INITIAL_INPUT).canAdd).toBe(false)
    const chosen = { ...rows[1], choice: { place: rows[1].sameNames[1], query: '중앙시장' } }
    expect(selectionOf([rows[0], chosen], INITIAL_INPUT).canAdd).toBe(true)
    expect(selectionOf([rows[0], { ...rows[1], checked: false }], INITIAL_INPUT).canAdd).toBe(true)
  })

  test('"더 보기"는 다음 쪽에서 이름이 같은 곳만 겹치지 않게 더한다', async () => {
    const { rows } = await match([say('중앙시장')])
    const more = await findMoreSameNames(rows[0], search)
    expect(more?.sameNames.map((p) => p.placeId)).toEqual(['6', '7', '9'])
    expect(more?.nextPage).toBeNull()
    expect(await findMoreSameNames(rows[0], async () => ({ status: 'unavailable' }))).toBeNull()
  })
})

test('다른 줄에서 고른 곳과 이미 넣은 곳은 고를 수 없다', async () => {
  const { rows } = await match([say('경복궁'), say('익선동')])
  const taken = takenForRow(rows, 0, inputWith('9'))
  expect([taken.has('3'), taken.has('9'), taken.has('1')]).toEqual([true, true, false])
})

test('남은 자리 안에서 1곳 이상 골라야 한다', async () => {
  const input = inputWith('a', 'b', 'c', 'd', 'e')
  const { rows } = await match([say('경복궁'), say('익선동'), say('남산타워')], input)
  expect(selectionOf(rows, input)).toMatchObject({ remaining: 2, canAdd: false })
  expect(selectionOf([rows[0], rows[1], { ...rows[2], checked: false }], input).canAdd).toBe(true)
  expect(selectionOf(rows.map((r) => ({ ...r, checked: false })), input).canAdd).toBe(false)
})

test('목록 뒤에 더하고, 겹치는 고정은 있던 것을 지키며 알려 준다', async () => {
  const input = updateEntry(inputWith('a'), 'a', { stayMinutes: 60, pin: 'last', hardByTransit: false })
  const { rows } = await match([say('익선동', 90, 'first'), say('남산타워', null, 'last')], input)
  const added = addRows(input, rows)
  expect(added.input.entries.map((e) => [e.ref.placeId, e.ref.query, e.stayMinutes, e.pin])).toEqual([
    ['a', 'a', 60, 'last'],
    ['3', '익선동', 90, 'first'],
    ['4', '남산타워', 60, 'none'],
  ])
  expect(added.droppedPins).toEqual([{ name: 'YTN서울타워', pin: 'last' }])
})
