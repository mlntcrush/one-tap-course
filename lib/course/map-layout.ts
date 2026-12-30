import type { LatLng } from './types'

/** 핀의 가운데가 놓일 수 있는 자리. 가로를 100으로 본 크기이고, 390px 휴대폰의 약 273x194px에 맞췄다. */
export const PIN_AREA = { width: 100, height: 71 }

/** 핀끼리 이보다 가까우면 서로 밀어내 번호가 보이게 한다. */
export const MIN_PIN_GAP = 10

const MAX_PUSHES = 300
/** 좌표가 같은 핀들을 서로 다른 쪽으로 밀기 위한 각도(황금각). */
const SPREAD_ANGLE = 2.4
/** 한 줄로 늘어선 핀들이 옆으로도 벌어지도록 미는 방향을 조금 튼다. */
const PUSH_TURN = 0.2

type Point = { x: number; y: number }

/** 좌표를 간이 지도 안의 자리로 바꾼다. 북쪽이 위이고, 같은 입력이면 늘 같은 자리다. */
export function layoutPins(points: LatLng[]): Point[] {
  return pushApart(fit(points))
}

/** 가로와 세로의 비율을 지키면서 가운데에 꽉 차게 맞춘다. */
function fit(points: LatLng[]): Point[] {
  const middleLat = points.reduce((total, p) => total + p.lat, 0) / points.length
  const lngScale = Math.cos((middleLat * Math.PI) / 180)
  const flat = points.map((p) => ({ x: p.lng * lngScale, y: -p.lat }))

  const xs = flat.map((p) => p.x)
  const ys = flat.map((p) => p.y)
  const [left, right] = [Math.min(...xs), Math.max(...xs)]
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)]
  const scale = Math.min(PIN_AREA.width / (right - left), PIN_AREA.height / (bottom - top))
  const zoom = Number.isFinite(scale) ? scale : 0 // 모든 좌표가 같다

  return flat.map((p) => ({
    x: clamp(PIN_AREA.width / 2 + (p.x - (left + right) / 2) * zoom, PIN_AREA.width),
    y: clamp(PIN_AREA.height / 2 + (p.y - (top + bottom) / 2) * zoom, PIN_AREA.height),
  }))
}

function pushApart(start: Point[]): Point[] {
  const pins = start.map((p) => ({ ...p }))
  const move = (pin: Point, dx: number, dy: number) => {
    pin.x = clamp(pin.x + dx, PIN_AREA.width)
    pin.y = clamp(pin.y + dy, PIN_AREA.height)
  }
  for (let push = 0; push < MAX_PUSHES; push++) {
    let moved = false
    pins.forEach((a, i) => {
      pins.slice(i + 1).forEach((b, offset) => {
        const distance = Math.hypot(b.x - a.x, b.y - a.y)
        if (distance >= MIN_PIN_GAP * 0.99) return
        moved = true
        const angle =
          distance > 0.001 ? Math.atan2(b.y - a.y, b.x - a.x) + PUSH_TURN : (i + offset + 1) * SPREAD_ANGLE
        const half = (MIN_PIN_GAP - distance) / 2
        move(a, -Math.cos(angle) * half, -Math.sin(angle) * half)
        move(b, Math.cos(angle) * half, Math.sin(angle) * half)
      })
    })
    if (!moved) break
  }
  return pins
}

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max)

export type LabelSpot = { side: 'above' | 'below'; align: 'left' | 'center' | 'right' }

// 390px 휴대폰에서 핀 자리의 가로는 약 273px이다. 아래 크기는 그 픽셀을 100으로 나눈 단위로 바꾼 값이다.
const UNIT_PX = 2.73
const PIN_RADIUS = 12 / UNIT_PX
// 글의 높이 16px과 핀 사이 2px
const LABEL_HEIGHT = 18 / UNIT_PX
const LABEL_MAX_WIDTH = 112 / UNIT_PX

type Box = { left: number; right: number; top: number; bottom: number }

const overlaps = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

function labelBox(pin: Point, name: string, { side, align }: LabelSpot): Box {
  const px = [...name].reduce((total, ch) => total + (ch.charCodeAt(0) < 128 ? 7.5 : 11.5), 8)
  const width = Math.min(px / UNIT_PX, LABEL_MAX_WIDTH)
  const left =
    align === 'left' ? pin.x - PIN_RADIUS : align === 'right' ? pin.x + PIN_RADIUS - width : pin.x - width / 2
  const top = side === 'below' ? pin.y + PIN_RADIUS : pin.y - PIN_RADIUS - LABEL_HEIGHT
  return { left, right: left + width, top, bottom: top + LABEL_HEIGHT }
}

/**
 * 이름표를 둘 자리. 다른 핀이나 먼저 놓은 이름표를 가리면 null이다.
 * 이름표가 없어도 번호로 시간표에서 찾을 수 있다.
 */
export function placeLabels(pins: Point[], names: string[]): (LabelSpot | null)[] {
  const pinBoxes = pins.map(({ x, y }) => ({
    left: x - PIN_RADIUS,
    right: x + PIN_RADIUS,
    top: y - PIN_RADIUS,
    bottom: y + PIN_RADIUS,
  }))
  const placed: Box[] = []
  return pins.map((pin, i) => {
    const align = pin.x > 75 ? 'right' : pin.x < 25 ? 'left' : 'center'
    const sides = pin.y < PIN_AREA.height * 0.7 ? (['below', 'above'] as const) : (['above', 'below'] as const)
    for (const side of sides) {
      const box = labelBox(pin, names[i], { side, align })
      const blocked = [...pinBoxes.filter((_, j) => j !== i), ...placed].some((b) => overlaps(box, b))
      if (blocked) continue
      placed.push(box)
      return { side, align }
    }
    return null
  })
}
