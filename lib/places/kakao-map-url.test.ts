import { expect, test } from 'vitest'
import { fakePlace } from './fake-search'
import { kakaoRouteUrl } from './kakao-map-url'

const from = fakePlace('a', { name: '서울역', lat: 37.55, lng: 126.97 })
const to = fakePlace('b', { name: '경복궁', lat: 37.57, lng: 126.98 })
const pathOf = (url: string) => decodeURIComponent(new URL(url).pathname)

test.each([
  ['transit', 'traffic'],
  ['walk', 'walk'],
  ['taxi', 'car'],
] as const)('%s 구간은 %s 길찾기로 연다', (mode, by) => {
  const url = kakaoRouteUrl(from, to, mode)
  expect(new URL(url).origin).toBe('https://map.kakao.com')
  expect(pathOf(url)).toBe(`/link/by/${by}/서울역,37.55,126.97/경복궁,37.57,126.98`)
})

test('이름에 든 쉼표, 빗금, 물음표가 주소의 칸을 깨지 않는다', () => {
  const url = kakaoRouteUrl(fakePlace('a', { ...from, name: '카페 A, B/C?#' }), to, 'walk')
  expect(new URL(url).pathname.split('/')).toHaveLength(6)
  expect(pathOf(url)).toContain('/카페 A B C?#,37.55,126.97/')
})

test('현재 위치(장소 ID 없음)에서 출발하면 목적지만 넘기고 좌표는 넘기지 않는다 (RE-10)', () => {
  const here = { placeId: null, name: '현재 위치', address: '', lat: 37.98765, lng: 126.12345 }
  const url = kakaoRouteUrl(here, to, 'transit')
  expect(url).toBe('https://map.kakao.com/link/to/b')
  const toStation = kakaoRouteUrl(here, { ...to, placeId: null }, 'transit')
  expect(pathOf(toStation)).toBe('/link/to/경복궁,37.57,126.98')
})
