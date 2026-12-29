'use client'

import { ChevronRightIcon, FootprintsIcon, TrainFrontIcon } from 'lucide-react'
import { LastTrainNotice, PinBadge, StopDot, stopMark, TaxiBadge } from './bits'
import { formatDuration, LEG_LABEL, type Course, type LegMode } from '@/lib/mock-data'
import { cn } from '@/lib/utils'

const DOT_CENTER = 22

function railClass(mode: LegMode | undefined) {
  if (!mode) return 'hidden'
  if (mode === 'walk') return 'border-l-4 border-dotted border-primary'
  if (mode === 'taxi') return 'border-l-4 border-solid border-caution'
  return 'border-l-4 border-solid border-primary'
}

function minutesBetween(a: string, b: string) {
  const [ah, am] = a.split(':').map(Number)
  const [bh, bm] = b.split(':').map(Number)
  return bh * 60 + bm - (ah * 60 + am)
}

export function Timeline({
  course,
  onLegClick,
}: {
  course: Course
  onLegClick: (legIndex: number) => void
}) {
  let placeNo = 0
  return (
    <ol className="flex flex-col" aria-label="시간표">
      {course.stops.map((stop, i) => {
        if (stop.kind === 'place') placeNo += 1
        const mark = stopMark(stop.kind, placeNo)
        const prevLeg = course.legs[i - 1]
        const nextLeg = course.legs[i]
        const next = course.stops[i + 1]
        const stay = stop.leave ? minutesBetween(stop.arrive, stop.leave) : 0
        return (
          <li key={`${stop.name}-${i}`} className="flex flex-col">
            <div className="grid grid-cols-[3.25rem_2rem_1fr] gap-x-3">
              <div className="flex flex-col py-2 text-right tabular-nums">
                <span className="text-base leading-6 font-bold">{stop.arrive}</span>
                {stop.leave ? (
                  <span className="text-sm leading-5 text-muted-foreground">{stop.leave}</span>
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
                  <StopDot kind={stop.kind} label={mark} />
                </span>
              </div>
              <div className="flex min-w-0 flex-col py-2">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-base leading-6 font-bold break-keep">{stop.name}</span>
                  {stop.pin ? <PinBadge pin={stop.pin} /> : null}
                </span>
                <span className="text-sm leading-5 text-muted-foreground">
                  {stop.kind === 'origin' || stop.kind === 'current'
                    ? '출발'
                    : stop.kind === 'end'
                      ? '도착'
                      : `${formatDuration(stay)} 머무름`}
                </span>
              </div>
            </div>

            {nextLeg && next ? (
              <button
                type="button"
                onClick={() => onLegClick(i)}
                aria-label={`${stop.name}에서 ${next.name}까지 ${LEG_LABEL[nextLeg.mode]} ${formatDuration(nextLeg.minutes)}${nextLeg.warning ? ', 막차 시간을 확인하세요' : ''}. 자세히 보기`}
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
                      <span className="font-semibold tabular-nums">{formatDuration(nextLeg.minutes)}</span>
                    </span>
                    {nextLeg.warning === 'last-train' ? <LastTrainNotice /> : null}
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
