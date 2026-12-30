'use client'

import { ArrowUpDownIcon, ChevronLeftIcon, PencilIcon, RotateCcwIcon } from 'lucide-react'
import { useApp } from './app-state'
import { bigButton, btn } from './bits'
import { RouteMap } from './route-map'
import { Timeline } from './timeline'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { clockTime, dayLabel, formatDuration } from '@/lib/course/format'
import { extraTimeText, movableRange } from '@/lib/course/reorder'
import { COURSE_LABEL, type Course, type CourseKind } from '@/lib/course/trip'
import { cn } from '@/lib/utils'

export function ResultScreen() {
  const { state, patch, courses, backToInput, backToOriginal } = useApp()
  const active = courses.find((c) => c.kind === state.activeCourse) ?? courses[0]
  if (!active) return null

  if (state.replan) {
    return (
      <main className="flex flex-col gap-4 pt-2 pb-16">
        <div className="px-3">
          <button type="button" className={btn.plain} onClick={backToOriginal}>
            <ChevronLeftIcon className="size-5" aria-hidden="true" />
            원래 코스로
          </button>
        </div>
        <h1 className="px-5 text-xl font-bold tracking-tight">현재 위치에서 다시 짠 코스</h1>
        <CourseView course={active} />
      </main>
    )
  }

  if (state.confirmed) {
    return (
      <main className="flex flex-col gap-5 pt-7 pb-16">
        <h1 className="px-5 text-2xl font-bold tracking-tight">확정한 코스</h1>
        <CourseView course={active} />
      </main>
    )
  }

  return (
    <main className="flex flex-col gap-4 pt-2 pb-16">
      <div className="px-3">
        <button type="button" className={btn.plain} onClick={backToInput}>
          <ChevronLeftIcon className="size-5" aria-hidden="true" />
          입력으로
        </button>
      </div>

      {courses.length > 1 ? (
        <Tabs
          value={active.kind}
          onValueChange={(v) => patch({ activeCourse: v as CourseKind })}
          className="gap-6"
        >
          <div className="px-5">
            <TabsList className="w-full rounded-xl p-1 group-data-horizontal/tabs:h-12">
              {courses.map((c) => (
                <TabsTrigger
                  key={c.kind}
                  value={c.kind}
                  className="min-h-10 rounded-lg px-1 text-base font-medium data-active:font-bold data-active:text-primary"
                >
                  {COURSE_LABEL[c.kind]}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {courses.map((c) => (
            <TabsContent key={c.kind} value={c.kind} className="text-base">
              <CourseView course={c} />
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        <div className="flex flex-col gap-5">
          <h1 className="px-5 text-xl font-bold tracking-tight">{COURSE_LABEL[active.kind]}</h1>
          <CourseView course={active} />
        </div>
      )}
    </main>
  )
}

function CourseView({ course }: { course: Course }) {
  const { state, courses, openSheet } = useApp()
  const { stops, schedule } = course

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="요약" className="flex flex-col gap-4 px-5">
        <p className="flex flex-wrap items-baseline gap-x-1.5 font-bold tracking-tight tabular-nums">
          <BigTime minutes={stops[0].leaveAt} word="출발" />
          <span className="text-xl text-muted-foreground" aria-hidden="true">
            {'→'}
          </span>
          <BigTime minutes={schedule.arriveAt} word="도착" className="text-primary" />
        </p>
        {course.kind === 'mine' ? (
          <p className="-mt-2 font-medium text-muted-foreground">
            {extraTimeText(course, courses[0])}
          </p>
        ) : null}
        <dl className="grid grid-cols-3 divide-x divide-border">
          <Stat label="예상 이동 시간" value={formatDuration(schedule.moveMinutes)} />
          <Stat label="예상 도보 시간" value={formatDuration(schedule.walkMinutes)} />
          <Stat label="머무는 시간" value={formatDuration(schedule.stayMinutes)} />
        </dl>
      </section>

      <section aria-label="간이 지도" className="px-5">
        <RouteMap course={course} />
      </section>

      <section aria-labelledby={`tt-${course.kind}`} className="flex flex-col gap-1 px-5">
        <h2 id={`tt-${course.kind}`} className="text-xl font-bold tracking-tight">
          시간표
        </h2>
        <Timeline
          course={course}
          onLegClick={(legIndex) => openSheet({ type: 'segment', kind: course.kind, legIndex })}
        />
      </section>

      {state.confirmed ? <TravelMenu /> : <DraftMenu course={course} />}
    </div>
  )
}

const toTop = () => window.scrollTo({ top: 0 })

/** 확정하기 전 */
function DraftMenu({ course }: { course: Course }) {
  const { state, openSheet, confirmCourse } = useApp()
  const { start, end } = movableRange(state.trip?.places ?? [])
  return (
    <section aria-label="코스 메뉴" className="flex flex-col gap-2 px-5">
      <button
        type="button"
        className={btn.secondary}
        disabled={end - start <= 1}
        onClick={() => openSheet({ type: 'reorder', kind: course.kind })}
      >
        <ArrowUpDownIcon className="size-5 shrink-0" aria-hidden="true" />
        순서 바꾸기
      </button>
      {course.kind === 'mine' ? (
        <p id="mine-notice" className="pt-2 break-keep text-muted-foreground">
          내 순서는 저장되지 않아요. 확정한 뒤 새로고침하면 확정하기 전 화면으로 돌아가요
        </p>
      ) : null}
      <button
        type="button"
        className={cn(btn.primary, bigButton)}
        aria-describedby={course.kind === 'mine' ? 'mine-notice' : undefined}
        onClick={() => {
          confirmCourse(course.kind)
          toTop()
        }}
      >
        이 코스로 확정
      </button>
    </section>
  )
}

/** 확정한 뒤, 여행 중에 쓴다. 다시 짠 결과에서도 또 다시 짤 수 있다. */
function TravelMenu() {
  const { state, openSheet, reopenCourse, backToOriginal } = useApp()
  return (
    <section aria-label="코스 메뉴" className="flex flex-col gap-2 px-5">
      <button type="button" className={btn.primary} onClick={() => openSheet({ type: 'visited' })}>
        <RotateCcwIcon className="size-5 shrink-0" aria-hidden="true" />
        남은 곳 다시 짜기
      </button>
      {state.replan ? (
        <button
          type="button"
          className={btn.secondary}
          onClick={() => {
            backToOriginal()
            toTop()
          }}
        >
          원래 코스 보기
        </button>
      ) : (
        <button
          type="button"
          className={btn.secondary}
          onClick={() => {
            reopenCourse()
            toTop()
          }}
        >
          <PencilIcon className="size-5 shrink-0" aria-hidden="true" />
          다시 고치기
        </button>
      )}
    </section>
  )
}

/** 좁은 화면에서 줄이 바뀌어도 시각과 "출발", "도착"은 떨어지지 않는다. */
function BigTime({ minutes, word, className }: { minutes: number; word: string; className?: string }) {
  const day = dayLabel(minutes)
  return (
    <span className="inline-flex items-baseline gap-x-1.5 whitespace-nowrap">
      {day ? <span className={cn('text-base font-semibold tracking-normal', className)}>{day}</span> : null}
      <span className={cn('text-[clamp(1.75rem,9vw,2.25rem)] leading-tight', className)}>
        {clockTime(minutes)}
      </span>
      <span className="text-base font-semibold tracking-normal">{word}</span>
    </span>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col pl-3.5 first:pl-0 max-[359px]:pl-2">
      <dt className="text-sm font-medium break-keep text-muted-foreground max-[359px]:text-xs">{label}</dt>
      <dd className="text-lg font-bold break-keep tabular-nums max-[359px]:text-base">{value}</dd>
    </div>
  )
}
