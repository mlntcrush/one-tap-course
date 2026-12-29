import { LESS_WALK_MAX_EXTRA_MINUTES } from './rules'
import { travelBetween } from './travel-time'
import type { CourseRequest, PinMode, VisitOrder } from './types'

export type CourseOrders = {
  fast: VisitOrder
  /** 빠른 코스와 순서가 같으면 null */
  lessWalk: VisitOrder | null
}

type Candidate = { order: VisitOrder; move: number; walk: number }

/** 고정한 자리를 지키는 모든 순서를 비교해 빠른 코스와 덜 걷는 코스를 고른다. */
export function chooseOrders(request: CourseRequest): CourseOrders {
  const candidates = measure(request, possibleOrders(request))

  // 후보는 넣은 순서가 앞서는 것부터 있으므로, 동점이면 먼저 나온 것을 그대로 둔다.
  const fast = pickFirstBest(candidates, (a, b) => a.move - b.move || a.walk - b.walk)
  const lessWalk = pickFirstBest(
    candidates.filter((c) => c.move <= fast.move + LESS_WALK_MAX_EXTRA_MINUTES),
    (a, b) => a.walk - b.walk || a.move - b.move,
  )
  return { fast: fast.order, lessWalk: lessWalk === fast ? null : lessWalk.order }
}

function pickFirstBest(candidates: Candidate[], compare: (a: Candidate, b: Candidate) => number) {
  return candidates.reduce((best, c) => (compare(c, best) < 0 ? c : best))
}

function possibleOrders({ places }: CourseRequest): VisitOrder[] {
  const pinnedAt = (pin: PinMode) => {
    const found = places.flatMap((place, i) => (place.pin === pin ? [i] : []))
    if (found.length > 1) throw new Error(`"${pin}" 자리에는 한 곳만 고정할 수 있어요`)
    return found
  }
  const first = pinnedAt('first')
  const last = pinnedAt('last')
  const free = places.flatMap((place, i) => (place.pin === 'none' ? [i] : []))
  return permute(free).map((middle) => [...first, ...middle, ...last])
}

/** 넣은 순서가 앞서는 것부터(사전순) 모든 순서를 만든다. */
function permute(items: number[]): number[][] {
  if (items.length === 0) return [[]]
  return items.flatMap((item) =>
    permute(items.filter((other) => other !== item)).map((rest) => [item, ...rest]),
  )
}

/** 구간마다 반올림한 시간을 먼저 구해 두고, 순서마다 더한다. */
function measure(request: CourseRequest, orders: VisitOrder[]): Candidate[] {
  const points = [request.origin, ...request.places, request.destination]
  const travels = points.map((from) => points.map((to) => travelBetween(from, to)))

  return orders.map((order) => {
    const route = [0, ...order.map((i) => i + 1), points.length - 1]
    const legs = route.slice(1).map((to, i) => travels[route[i]][to])
    return {
      order,
      move: legs.reduce((total, leg) => total + leg.minutes, 0),
      walk: legs.reduce((total, leg) => total + leg.walkMinutes, 0),
    }
  })
}
