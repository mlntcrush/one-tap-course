'use client'

import { useRef, useState } from 'react'
import { GripVerticalIcon } from 'lucide-react'
import { useApp, useDraft, useSheet } from '../app-state'
import { btn, PinBadge, StopDot } from '../bits'
import { Sheet } from '../sheet'
import { formatDuration, fullTime } from '@/lib/course/format'
import { extraTimeText, isSameOrder, movableRange, moveVisit } from '@/lib/course/reorder'
import { courseOf, type CourseStop } from '@/lib/course/trip'
import type { VisitOrder } from '@/lib/course/types'
import { cn } from '@/lib/utils'

/** 끄는 손가락이 목록의 위아래 끝에 이만큼 가까우면 목록을 넘긴다. */
const SCROLL_EDGE_PX = 48
const SCROLL_STEP_PX = 12

/* B-2 */
export function ReorderSheet() {
  const { open, sheet, close } = useSheet('reorder')
  const { state, courses, saveMyOrder } = useApp()
  const { trip } = state
  const opened = courses.find((c) => c.kind === sheet?.kind)?.schedule.order ?? []
  const [startOrder] = useDraft<VisitOrder>(open, () => opened)
  const [order, setOrder] = useDraft<VisitOrder>(open, () => opened)
  /** 끄는 장소의 자리와, 놓으면 들어갈 틈. 틈 n은 n번째 장소의 바로 앞이다. */
  const [drag, setDrag] = useState<{ from: number; gap: number } | null>(null)
  const [announce, setAnnounce] = useState('')
  const rows = useRef<(HTMLLIElement | null)[]>([])

  if (!trip || order.length === 0) return null

  const course = courseOf(trip, 'mine', order)
  const visits = course.stops.slice(1, -1)
  const origin = course.stops[0]
  const destination = course.stops[course.stops.length - 1]
  const { start, end } = movableRange(trip.places)
  const changed = !isSameOrder(order, startOrder)

  const move = (from: number, to: number) => {
    const next = moveVisit(trip.places, order, from, to)
    if (isSameOrder(next, order)) return
    setOrder(next)
    const moved = courseOf(trip, 'mine', next)
    setAnnounce(
      `${visits[from].place.name}, ${next.indexOf(order[from]) + 1}번째. ${fullTime(moved.schedule.arriveAt)} 도착`,
    )
  }

  const gapAt = (y: number) => {
    let gap = start
    for (let i = start; i < end; i++) {
      const box = rows.current[i]?.getBoundingClientRect()
      if (box && y > box.top + box.height / 2) gap = i + 1
    }
    return gap
  }

  const scrollNearEdge = (handle: HTMLElement, y: number) => {
    const list = handle.closest<HTMLElement>('[data-sheet-body]')
    if (!list) return
    const { top, bottom } = list.getBoundingClientRect()
    if (y < top + SCROLL_EDGE_PX) list.scrollBy({ top: -SCROLL_STEP_PX })
    else if (y > bottom - SCROLL_EDGE_PX) list.scrollBy({ top: SCROLL_STEP_PX })
  }

  // 제자리의 앞뒤 틈에 놓으면 바뀌는 것이 없으므로 선을 보여주지 않는다
  const lineAt = drag && drag.gap !== drag.from && drag.gap !== drag.from + 1 ? drag.gap : null

  return (
    <Sheet
      open={open}
      onClose={close}
      title="순서 바꾸기"
      description="손잡이를 끌어 순서를 바꿔 주세요"
      footer={
        <>
          {changed ? (
            <button type="button" className={cn(btn.outline, 'flex-1')} onClick={() => setOrder(startOrder)}>
              처음 순서로
            </button>
          ) : null}
          <button
            type="button"
            className={cn(btn.primary, 'flex-1')}
            onClick={() => (changed ? saveMyOrder(order) : close())}
          >
            완료
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1 rounded-xl bg-muted px-4 py-3">
          <p className="text-base font-bold tabular-nums">
            이동 {formatDuration(course.schedule.moveMinutes)}, {fullTime(course.schedule.arriveAt)} 도착 (예상)
          </p>
          {changed ? (
            <p className="text-sm text-muted-foreground">{extraTimeText(course, courses[0])}</p>
          ) : null}
        </div>

        <div className="flex flex-col">
          <EndRow stop={origin} />
          <ol className="flex flex-col" aria-label="방문 순서">
            {visits.map((stop, i) => {
              const movable = i >= start && i < end
              return (
                <li
                  key={order[i]}
                  ref={(el) => {
                    rows.current[i] = el
                  }}
                  className="relative"
                >
                  {lineAt === i ? <DropLine position="top" /> : null}
                  <div
                    className={cn(
                      'flex min-h-14 items-center gap-3 border-b border-border bg-background pl-1',
                      drag?.from === i && 'rounded-xl border-2 border-dashed border-primary bg-primary-soft',
                    )}
                  >
                    <StopDot kind="place" label={stop.mark} />
                    <span className="flex min-w-0 flex-1 flex-col py-1.5">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span
                          className={cn(
                            'text-base font-semibold break-keep wrap-anywhere',
                            !movable && 'text-muted-foreground',
                          )}
                        >
                          {stop.place.name}
                        </span>
                        <PinBadge pin={stop.pin} />
                      </span>
                      <span className="text-sm text-muted-foreground tabular-nums">
                        {fullTime(stop.arriveAt)} - {fullTime(stop.leaveAt)}
                      </span>
                    </span>
                    {movable ? (
                      <button
                        type="button"
                        data-base-ui-swipe-ignore=""
                        aria-label={`${stop.place.name} 옮기기. 위아래 화살표 키로 옮길 수 있어요`}
                        className="flex size-12 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId)
                          setDrag({ from: i, gap: i })
                        }}
                        onPointerMove={(e) => {
                          if (drag?.from !== i) return
                          scrollNearEdge(e.currentTarget, e.clientY)
                          const gap = gapAt(e.clientY)
                          if (gap !== drag.gap) setDrag({ from: i, gap })
                        }}
                        onPointerUp={() => {
                          if (drag) move(i, drag.gap > i ? drag.gap - 1 : drag.gap)
                          setDrag(null)
                        }}
                        onPointerCancel={() => setDrag(null)}
                        onKeyDown={(e) => {
                          if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
                          e.preventDefault()
                          move(i, e.key === 'ArrowUp' ? i - 1 : i + 1)
                        }}
                      >
                        <GripVerticalIcon className="size-5" aria-hidden="true" />
                      </button>
                    ) : (
                      <span className="sr-only">옮길 수 없음</span>
                    )}
                  </div>
                  {lineAt === end && i === end - 1 ? <DropLine position="bottom" /> : null}
                </li>
              )
            })}
          </ol>
          <EndRow stop={destination} />
        </div>
        <p className="sr-only" aria-live="assertive">
          {announce}
        </p>
      </div>
    </Sheet>
  )
}

/** 출발지와 목적지. 옮길 수 없다. */
function EndRow({ stop }: { stop: CourseStop }) {
  return (
    <p className="flex min-h-11 items-center gap-3 border-b border-border pl-1 text-base font-semibold text-muted-foreground last:border-b-0">
      <StopDot kind={stop.kind} label={stop.mark} />
      <span className="min-w-0 flex-1 wrap-anywhere">{stop.place.name}</span>
      <span className="pr-2 text-sm font-normal tabular-nums">{fullTime(stop.arriveAt)}</span>
    </p>
  )
}

function DropLine({ position }: { position: 'top' | 'bottom' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-x-0 z-10 border-t-4 border-dashed border-primary',
        position === 'top' ? '-top-0.5' : '-bottom-0.5',
      )}
    />
  )
}
