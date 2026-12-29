'use client'

import { ArrowUpDownIcon, ChevronLeftIcon, RotateCcwIcon } from 'lucide-react'
import { useApp } from './app-state'
import { btn } from './bits'
import { RouteMap } from './route-map'
import { Timeline } from './timeline'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { clockTime, dayLabel, formatDuration } from '@/lib/course/format'
import { COURSE_LABEL, type Course, type CourseKind } from '@/lib/course/trip'

export function ResultScreen() {
  const { state, patch, courses } = useApp()
  const active = courses.find((c) => c.kind === state.activeCourse) ?? courses[0]
  if (!active) return null

  return (
    <main className="flex flex-col gap-5 pt-2 pb-24">
      <div className="px-2">
        <button
          type="button"
          className={btn.ghost}
          onClick={() => patch({ screen: 'input', sheet: null })}
        >
          <ChevronLeftIcon className="size-5" aria-hidden="true" />
          입력으로
        </button>
      </div>

      {courses.length > 1 ? (
        <Tabs
          value={active.kind}
          onValueChange={(v) => patch({ activeCourse: v as CourseKind })}
          className="gap-5"
        >
          <div className="px-4">
            <TabsList className="w-full rounded-xl p-1 group-data-horizontal/tabs:h-12">
              {courses.map((c) => (
                <TabsTrigger
                  key={c.kind}
                  value={c.kind}
                  className="min-h-10 rounded-lg px-2 text-base font-semibold data-active:text-primary"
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
          <h1 className="px-4 text-lg font-bold">{COURSE_LABEL[active.kind]}</h1>
          <CourseView course={active} />
        </div>
      )}
    </main>
  )
}

function CourseView({ course }: { course: Course }) {
  const { openSheet } = useApp()
  const { stops, schedule } = course

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="요약" className="flex flex-col gap-4 px-4">
        <p className="flex flex-wrap items-baseline gap-x-2 font-bold tracking-tight tabular-nums">
          <BigTime minutes={stops[0].leaveAt} />
          <span className="text-base font-semibold">출발</span>
          <span className="text-2xl text-muted-foreground" aria-hidden="true">
            {'→'}
          </span>
          <BigTime minutes={schedule.arriveAt} className="text-primary" />
          <span className="text-base font-semibold">도착</span>
        </p>
        <dl className="grid grid-cols-3 divide-x divide-border border-y border-border py-3">
          <Stat label="예상 이동 시간" value={formatDuration(schedule.moveMinutes)} />
          <Stat label="예상 도보 시간" value={formatDuration(schedule.walkMinutes)} />
          <Stat label="머무는 시간" value={formatDuration(schedule.stayMinutes)} />
        </dl>
      </section>

      <section aria-label="간이 지도" className="px-4">
        <RouteMap course={course} />
      </section>

      <section aria-labelledby={`tt-${course.kind}`} className="flex flex-col gap-2 px-4">
        <h2 id={`tt-${course.kind}`} className="text-lg font-bold">
          시간표
        </h2>
        <Timeline
          course={course}
          onLegClick={(legIndex) => openSheet({ type: 'segment', kind: course.kind, legIndex })}
        />
      </section>

      {/* 4단계와 5단계에서 켠다 */}
      <section aria-label="코스 메뉴" className="flex flex-col gap-2 px-4">
        <button type="button" className={btn.outline} disabled>
          <ArrowUpDownIcon className="size-5 shrink-0" aria-hidden="true" />
          순서 바꾸기
          <span className="ml-auto text-sm font-medium">준비 중</span>
        </button>
        <button type="button" className={btn.outline} disabled>
          <RotateCcwIcon className="size-5 shrink-0" aria-hidden="true" />
          남은 곳 다시 짜기
          <span className="ml-auto text-sm font-medium">준비 중</span>
        </button>
      </section>
    </div>
  )
}

function BigTime({ minutes, className }: { minutes: number; className?: string }) {
  const day = dayLabel(minutes)
  return (
    <span className={className}>
      {day ? <span className="mr-1.5 text-base font-semibold">{day}</span> : null}
      <span className="text-[clamp(1.875rem,9vw,2.5rem)] leading-tight">{clockTime(minutes)}</span>
    </span>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 px-2 first:pl-0 last:pr-0">
      <dt className="text-xs text-muted-foreground break-keep">{label}</dt>
      <dd className="text-base font-bold tabular-nums break-keep">{value}</dd>
    </div>
  )
}
