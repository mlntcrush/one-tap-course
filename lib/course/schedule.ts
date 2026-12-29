import { LAST_TRAIN_FROM_MINUTE, LAST_TRAIN_UNTIL_MINUTE, MINUTES_PER_DAY } from './rules'
import { travelBetween } from './travel-time'
import type { CourseRequest, Leg, Schedule, Stop, VisitOrder } from './types'

function isLastTrainTime(minutes: number) {
  const minuteOfDay = minutes % MINUTES_PER_DAY
  return minuteOfDay >= LAST_TRAIN_FROM_MINUTE || minuteOfDay < LAST_TRAIN_UNTIL_MINUTE
}

/** 정해진 순서대로 시간표를 만든다. 추천한 순서와 사용자가 바꾼 순서에 함께 쓴다. */
export function buildSchedule(request: CourseRequest, order: VisitOrder): Schedule {
  const points = [request.origin, ...order.map((i) => request.places[i]), request.destination]
  const stays = [0, ...order.map((i) => request.places[i].stayMinutes), 0]

  const stops: Stop[] = [{ arriveAt: request.departAt, leaveAt: request.departAt }]
  const legs: Leg[] = []
  for (let i = 1; i < points.length; i++) {
    const { leaveAt } = stops[i - 1]
    const travel = travelBetween(points[i - 1], points[i])
    const arriveAt = leaveAt + travel.minutes
    legs.push({ ...travel, checkLastTrain: travel.mode === 'transit' && isLastTrainTime(leaveAt) })
    stops.push({ arriveAt, leaveAt: arriveAt + stays[i] })
  }

  return {
    order,
    stops,
    legs,
    arriveAt: stops[stops.length - 1].arriveAt,
    moveMinutes: sum(legs.map((leg) => leg.minutes)),
    walkMinutes: sum(legs.map((leg) => leg.walkMinutes)),
    stayMinutes: sum(stays),
  }
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
