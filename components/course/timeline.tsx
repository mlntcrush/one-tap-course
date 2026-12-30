'use client'

import { ChevronRightIcon, FootprintsIcon, TrainFrontIcon } from 'lucide-react'
import { LastTrainNotice, PinBadge, StopDot, TaxiBadge } from './bits'
import { clockTime, dayLabel, formatDuration, LEG_LABEL } from '@/lib/course/format'
import { legLine } from '@/lib/course/leg-line'
import type { Course } from '@/lib/course/trip'

/** 줄의 맨 위에서 핀 가운데까지. 위 여백 8px과 핀 반지름 14px이다. */
const DOT_CENTER = 22

export function Timeline({
  course,
  onLegClick,
}: {
  course: Course
  onLegClick: (legIndex: number) => void
}) {
  const { stops } = course
  const { legs } = course.schedule
  return (
    <ol className="flex flex-col" aria-label="시간표">
      {stops.map((stop, i) => {
        const { name } = stop.place
        const nextLeg = legs[i]
        const next = stops[i + 1]
        // 머무는 동안 자정을 넘으면 떠나는 시각에도 날짜를 붙인다
        const arriveDay = dayLabel(stop.arriveAt)
        const leaveDay = dayLabel(stop.leaveAt)
        return (
          <li key={i} className="relative flex flex-col">
            {nextLeg ? (
              // 줄의 높이만큼 내려가면 다음 핀의 가운데다. 점선이 끊기지 않게 하나로 긋는다.
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute left-20 z-1 h-full w-1 -translate-x-1/2 overflow-visible"
                style={{ top: DOT_CENTER }}
              >
                <line x1="2" x2="2" y1="0" y2="100%" {...legLine(nextLeg.mode)} />
              </svg>
            ) : null}
            <div className="grid grid-cols-[3.25rem_2rem_1fr] gap-x-3">
              <div className="flex flex-col py-2 text-right tabular-nums">
                <span className="text-lg font-bold">
                  {arriveDay ? <DayLabel text={arriveDay} /> : null}
                  {clockTime(stop.arriveAt)}
                </span>
                {stop.kind === 'place' ? (
                  <span className="text-muted-foreground">
                    {leaveDay !== arriveDay ? <DayLabel text={leaveDay ?? ''} /> : null}
                    {clockTime(stop.leaveAt)}
                  </span>
                ) : null}
              </div>
              <div className="flex justify-center">
                <span className="relative z-10 mt-2 size-7 rounded-full ring-3 ring-background">
                  <StopDot kind={stop.kind} label={stop.mark} />
                </span>
              </div>
              <div className="flex min-w-0 flex-col py-2">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-lg font-semibold break-keep wrap-anywhere">{name}</span>
                  <PinBadge pin={stop.pin} />
                </span>
                <span className="text-muted-foreground">
                  {stop.kind === 'origin'
                    ? '출발'
                    : stop.kind === 'end'
                      ? '도착'
                      : `${formatDuration(stop.leaveAt - stop.arriveAt)} 머무름`}
                </span>
              </div>
            </div>

            {nextLeg && next ? (
              <button
                type="button"
                onClick={() => onLegClick(i)}
                aria-label={`${name}에서 ${next.place.name}까지 ${LEG_LABEL[nextLeg.mode]} 예상 ${formatDuration(nextLeg.minutes)}${nextLeg.checkLastTrain ? ', 막차 시간을 확인하세요' : ''}. 자세히 보기`}
                className="press group grid min-h-14 grid-cols-[3.25rem_2rem_1fr] gap-x-3 rounded-lg text-left hover:bg-muted active:bg-muted"
              >
                <span aria-hidden="true" />
                <span aria-hidden="true" />
                <span className="flex min-w-0 items-center gap-1 py-2">
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                      {nextLeg.mode === 'taxi' ? (
                        <TaxiBadge />
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-foreground">
                          {nextLeg.mode === 'walk' ? (
                            <FootprintsIcon className="size-4 text-brown" aria-hidden="true" />
                          ) : (
                            <TrainFrontIcon className="size-4 text-brown" aria-hidden="true" />
                          )}
                          {LEG_LABEL[nextLeg.mode]}
                        </span>
                      )}
                      <span className="font-semibold tabular-nums">예상 {formatDuration(nextLeg.minutes)}</span>
                    </span>
                    {nextLeg.checkLastTrain ? <LastTrainNotice /> : null}
                  </span>
                  <ChevronRightIcon
                    className="size-5 shrink-0 text-muted-foreground group-hover:text-foreground"
                    aria-hidden="true"
                  />
                </span>
              </button>
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}

function DayLabel({ text }: { text: string }) {
  return <span className="block text-xs font-semibold text-muted-foreground">{text}</span>
}
