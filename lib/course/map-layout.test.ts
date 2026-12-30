import { describe, expect, test } from 'vitest'
import { exampleTrip, SEOUL_STATION } from './example-trip'
import { layoutPins, MIN_PIN_GAP, PIN_AREA, placeLabels } from './map-layout'

const gaps = (pins: { x: number; y: number }[]) =>
  pins.flatMap((a, i) => pins.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y)))
const expectInside = (pins: { x: number; y: number }[]) => {
  for (const { x, y } of pins) {
    expect(x).toBeGreaterThanOrEqual(0)
    expect(x).toBeLessThanOrEqual(PIN_AREA.width)
    expect(y).toBeGreaterThanOrEqual(0)
    expect(y).toBeLessThanOrEqual(PIN_AREA.height)
  }
}

test('한 곳이면 가운데에 둔다', () => {
  expect(layoutPins([SEOUL_STATION])).toEqual([{ x: PIN_AREA.width / 2, y: PIN_AREA.height / 2 }])
})

test('북쪽이 위, 동쪽이 오른쪽이다', () => {
  const [south, northEast] = layoutPins([
    { lat: 37, lng: 127 },
    { lat: 37.1, lng: 127.1 },
  ])
  expect(northEast.y).toBeLessThan(south.y)
  expect(northEast.x).toBeGreaterThan(south.x)
})

test('가로와 세로의 비율을 지킨다', () => {
  // 동서로 길게 놓인 두 곳은 위아래로 벌어지지 않는다
  const [a, b] = layoutPins([
    { lat: 37, lng: 127 },
    { lat: 37.001, lng: 127.5 },
  ])
  expect(Math.abs(a.x - b.x)).toBeCloseTo(PIN_AREA.width)
  expect(Math.abs(a.y - b.y)).toBeLessThan(2)
})

describe('겹치거나 밖으로 나가지 않는다', () => {
  const near = (n: number, step: number) =>
    Array.from({ length: n }, (_, i) => ({ lat: 37.5 + i * step, lng: 127 }))
  test.each([
    ['6.5절의 예시', [SEOUL_STATION, ...exampleTrip().places]],
    ['좌표가 같은 두 곳', near(2, 0)],
    ['좌표가 같은 아홉 곳', near(9, 0)],
    ['몇 미터씩 떨어진 아홉 곳', near(9, 0.00001)],
    ['한 곳만 아주 먼 아홉 곳', [...near(8, 0.0001), { lat: 33.4, lng: 126.5 }]],
  ])('%s', (_label, points) => {
    const pins = layoutPins(points)
    expect(pins).toHaveLength(points.length)
    expectInside(pins)
    expect(Math.min(...gaps(pins))).toBeGreaterThan(MIN_PIN_GAP * 0.9)
    expect(layoutPins(points)).toEqual(pins)
  })
})

describe('이름표', () => {
  test('6.5절의 예시는 모두 보인다', () => {
    const places = [SEOUL_STATION, ...exampleTrip().places]
    expect(placeLabels(layoutPins(places), places.map((p) => p.name))).not.toContain(null)
  })

  test('떨어져 있으면 모두 보인다', () => {
    const pins = [{ x: 10, y: 10 }, { x: 50, y: 40 }, { x: 95, y: 70 }]
    expect(placeLabels(pins, ['경복궁', '익선동', '서울역'])).toEqual([
      { side: 'below', align: 'left' },
      { side: 'below', align: 'center' },
      { side: 'above', align: 'right' },
    ])
  })

  test('아래에 다른 핀이 있으면 위에 둔다', () => {
    const pins = [{ x: 50, y: 30 }, { x: 50, y: 41 }]
    expect(placeLabels(pins, ['경복궁', '익선동']).map((l) => l?.side)).toEqual(['above', 'below'])
  })

  test('위아래가 모두 막히면 숨긴다', () => {
    const pins = [{ x: 50, y: 30 }, { x: 50, y: 41 }, { x: 50, y: 19 }]
    expect(placeLabels(pins, ['가', '나', '다'])[0]).toBeNull()
  })
})
