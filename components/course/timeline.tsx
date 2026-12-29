'use client'

import { ChevronRightIcon, FootprintsIcon, TrainFrontIcon } from 'lucide-react'
import { LastTrainNotice, PinBadge, StopDot, TaxiBadge } from './bits'
import { clockTime, dayLabel, formatDuration, LEG_LABEL } from '@/lib/course/format'
import type { Course } from '@/lib/course/trip'
import type { LegMode } from '@/lib/course/types'
import { cn } from '@/lib/utils'

const DOT_CENTER = 22

function railClass(mode: LegMode | undefined) {
  if (!mode) return 'hidden'
  if (mode === 'walk') return 'border-l-4 border-dotted border-primary'
  if (mode === 'taxi') return 'border-l-4 border-solid border-caution'
  return 'border-l-4 border-solid border-primary'
}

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
        const prevLeg = legs[i - 1]
        const nextLeg = legs[i]
        const next = stops[i + 1]
        // 머무는 동안 자정을 넘으면 떠나는 시각에도 날짜를 붙인다
        const arriveDay = dayLabel(stop.arriveAt)
        const leaveDay = dayLabel(stop.leaveAt)
        return (
          <li key={i} className="flex flex-col">
            <div className="grid grid-cols-[3.25rem_2rem_1fr] gap-x-3">
              <div className="flex flex-col py-2 text-right tabular-nums">
                <span className="text-base leading-6 font-bold">
                  {arriveDay ? <DayLabel text={arriveDay} /> : null}
                  {clockTime(stop.arriveAt)}
                </span>
                {stop.kind === 'place' ? (
                  <span className="text-sm leading-5 text-muted-foreground">
                    {leaveDay !== arriveDay ? <DayLabel text={leaveDay ?? ''} /> : null}
                    {clockTime(stop.leaveAt)}
                  </span>
                ) : null}
              </div>
              <div className="relative flex justify-center">
                <span
                  aria-hidden="true"
                  className={cn('absolute top-0 left-1/2 w-0 -translate-x-1/2', railClass(prevLeg?.mode))}
                  style={{ height: DOT_CENTER }}
                />
                <span
                  aria-hidden="true"
                  className={cn('absolute bottom-0 left-1/2 w-0 -translate-x-1/2', railClass(nextLeg?.mode))}
                  style={{ top: DOT_CENTER }}
                />
                <span className="relative z-10 pt-2">
                  <StopDot kind={stop.kind} label={stop.mark} />
                </span>
              </div>
              <div className="flex min-w-0 flex-col py-2">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-base leading-6 font-bold break-keep wrap-anywhere">{name}</span>
                  <PinBadge pin={stop.pin} />
                </span>
                <span className="text-sm leading-5 text-muted-foreground">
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
                className="group grid min-h-14 grid-cols-[3.25rem_2rem_1fr] gap-x-3 rounded-lg text-left hover:bg-muted/70 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span aria-hidden="true" />
                <span className="relative flex justify-center" aria-hidden="true">
                  <span className={cn('absolute inset-y-0 left-1/2 w-0 -translate-x-1/2', railClass(nextLeg.mode))} />
                </span>
                <span className="flex min-w-0 items-center gap-2 py-2 pr-1">
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                      {nextLeg.mode === 'taxi' ? (
                        <TaxiBadge />
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-foreground">
                          {nextLeg.mode === 'walk' ? (
                            <FootprintsIcon className="size-4 text-primary" aria-hidden="true" />
                          ) : (
                            <TrainFrontIcon className="size-4 text-primary" aria-hidden="true" />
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
  return <span className="block text-xs leading-4 font-semibold text-muted-foreground">{text}</span>
}
