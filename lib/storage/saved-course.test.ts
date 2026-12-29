import { describe, expect, test } from 'vitest'
import type { CourseInput } from '../course/types'
import { INITIAL_INPUT } from '../places/edit-input'
import { SEOUL_STATION_PLACE_ID } from '../places/default-origin'
import {
  parseConfirmed,
  parseCourseInput,
  SAVED_COURSE_VERSION,
  serializeConfirmed,
  serializeCourseInput,
} from './saved-course'

const ref = (placeId: string) => ({ kind: 'kakao', placeId, query: `검색어${placeId}` }) as const
const entry = (placeId: string, over = {}) => ({
  ref: ref(placeId),
  stayMinutes: 60,
  pin: 'none' as const,
  hardByTransit: false,
  ...over,
})

const input: CourseInput = {
  origin: ref('10'),
  destination: ref('10'),
  departure: { mode: 'set', minuteOfDay: 13 * 60 + 23 },
  entries: [entry('1', { stayMinutes: 90, pin: 'first' }), entry('2', { pin: 'last', hardByTransit: true })],
}

/** 저장한 값의 일부를 바꿔서 다시 읽는다. */
const parseWith = (over: Record<string, unknown>, version: unknown = SAVED_COURSE_VERSION) =>
  parseCourseInput(JSON.stringify({ version, input: { ...input, ...over } }))

test('저장한 그대로 돌아온다', () => {
  expect(parseCourseInput(serializeCourseInput(input))).toEqual(input)
  expect(parseCourseInput(serializeCourseInput(INITIAL_INPUT))).toEqual(INITIAL_INPUT)
})

test('정해진 칸이 아닌 값은 저장하지도 읽지도 않는다', () => {
  const secret = { name: '비밀이름', address: '비밀주소', lat: 37.123456, lng: 127.654321 }
  const dirty = {
    ...input,
    ...secret,
    origin: { ...input.origin, ...secret },
    entries: input.entries.map((e) => ({ ...e, ...secret, ref: { ...e.ref, ...secret } })),
  }
  expect(serializeCourseInput(dirty)).toBe(serializeCourseInput(input))
  expect(parseCourseInput(JSON.stringify({ version: SAVED_COURSE_VERSION, input: dirty }))).toEqual(input)
})

describe('맞지 않으면 버린다', () => {
  test.each([null, '', '{', 'null', '[]', '1', '"글자"', '{}'])('깨진 값: %s', (raw) => {
    expect(parseCourseInput(raw)).toBeNull()
  })

  test.each([0, SAVED_COURSE_VERSION + 1, '1', undefined])('다른 버전: %s', (version) => {
    expect(parseCourseInput(JSON.stringify({ version, input }))).toBeNull()
  })

  test.each([0, 15, 45, 510, -30, '60', null])('머무는 시간: %s', (stayMinutes) => {
    expect(parseWith({ entries: [entry('1', { stayMinutes })] })).toBeNull()
  })

  test.each([-1, 1440, 30.5, '780', null])('출발 시각: %s', (minuteOfDay) => {
    expect(parseWith({ departure: { mode: 'set', minuteOfDay } })).toBeNull()
  })

  test.each([
    ['출발 방식', { departure: { mode: 'later' } }],
    ['고정', { entries: [entry('1', { pin: 'middle' })] }],
    ['가는 방법', { entries: [entry('1', { hardByTransit: 'yes' })] }],
    ['장소 ID 없음', { entries: [entry('1', { ref: { kind: 'kakao', query: '경복궁' } })] }],
    ['빈 장소 ID', { entries: [entry('1', { ref: { ...ref(''), query: '경복궁' } })] }],
    ['빈 검색어', { entries: [entry('1', { ref: { ...ref('1'), query: '  ' } })] }],
    ['가고 싶은 곳에 기본 출발지', { entries: [entry('1', { ref: { kind: 'default-origin' } })] }],
    ['출발지에 "출발지와 같음"', { origin: { kind: 'same-as-origin' } }],
    ['목록이 아님', { entries: {} }],
    ['목적지 없음', { destination: undefined }],
  ])('잘못된 값: %s', (_name, over) => {
    expect(parseWith(over)).toBeNull()
  })

  test('8곳', () => {
    const eight = Array.from({ length: 8 }, (_, i) => entry(String(i)))
    expect(parseWith({ entries: eight })).toBeNull()
    expect(parseWith({ entries: eight.slice(1) })).not.toBeNull()
  })

  test.each(['first', 'last'])('겹치는 고정: %s', (pin) => {
    expect(parseWith({ entries: [entry('1', { pin }), entry('2', { pin })] })).toBeNull()
  })

  test.each([
    ['가고 싶은 곳끼리', { entries: [entry('1'), entry('1')] }],
    ['출발지와', { origin: ref('1'), entries: [entry('1')] }],
    ['목적지와', { destination: ref('1'), entries: [entry('1')] }],
    ['기본 출발지인 서울역과', { origin: { kind: 'default-origin' }, entries: [entry(SEOUL_STATION_PLACE_ID!)] }],
  ])('겹치는 장소: %s', (_name, over) => {
    expect(parseWith(over)).toBeNull()
  })
})

describe('확정한 코스', () => {
  test.each(['fast', 'less-walk', 'mine'] as const)('%s: 저장한 그대로 돌아온다', (kind) => {
    expect(parseConfirmed(serializeConfirmed({ kind, input }))).toEqual({ kind, input })
  })

  test('종류와 입력만 저장한다. 순서나 카카오 정보가 섞여도 빠진다', () => {
    const dirty = { kind: 'mine' as const, input: { ...input, name: '비밀이름' }, order: [1, 0] }
    expect(serializeConfirmed(dirty)).toBe(serializeConfirmed({ kind: 'mine', input }))
  })

  test.each([
    ['없는 종류', { version: SAVED_COURSE_VERSION, kind: 'night', input }],
    ['종류 없음', { version: SAVED_COURSE_VERSION, input }],
    ['다른 버전', { version: 0, kind: 'fast', input }],
    ['잘못된 입력', { version: SAVED_COURSE_VERSION, kind: 'fast', input: { ...input, entries: null } }],
    ['장소 없음', { version: SAVED_COURSE_VERSION, kind: 'fast', input: { ...input, entries: [] } }],
  ])('%s: 읽지 않는다', (_label, saved) => {
    expect(parseConfirmed(JSON.stringify(saved))).toBeNull()
  })

  test('없거나 깨졌으면 null이다', () => {
    expect(parseConfirmed(null)).toBeNull()
    expect(parseConfirmed('{깨짐')).toBeNull()
  })
})
