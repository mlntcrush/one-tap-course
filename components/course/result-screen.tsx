'use client'

import { ArrowUpDownIcon, ChevronLeftIcon, InfoIcon, RotateCcwIcon, Share2Icon } from 'lucide-react'
import { useApp } from './app-state'
import { btn } from './bits'
import { RouteMap } from './route-map'
import { Timeline } from './timeline'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDuration, type Course, type CourseId } from '@/lib/mock-data'
import { cn } from '@/lib/utils'

export function ResultScreen() {
  const { state, patch, courses } = useApp()
  const active = courses.find((c) => c.id === state.activeCourse) ?? courses[0]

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

      {state.resultMode === 'shared' ? (
        <p className="mx-4 flex items-start gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm leading-relaxed text-foreground">
          <InfoIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          공유받은 코스예요. 바꿔도 친구의 원래 링크는 그대로예요
        </p>
      ) : null}

      {courses.length > 1 ? (
        <Tabs
          value={active.id}
          onValueChange={(v) => patch({ activeCourse: v as CourseId })}
          className="gap-5"
        >
          <div className="px-4">
            <TabsList className="w-full rounded-xl p-1 group-data-horizontal/tabs:h-12">
              {courses.map((c) => (
                <TabsTrigger
                  key={c.id}
                  value={c.id}
                  className="min-h-10 rounded-lg px-2 text-base font-semibold data-active:text-primary"
                >
                  {c.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {courses.map((c) => (
            <TabsContent key={c.id} value={c.id} className="text-base">
              <CourseView course={c} />
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        <div className="flex flex-col gap-5">
          <h1 className="px-4 text-lg font-bold">{active.label}</h1>
          <CourseView course={active} />
        </div>
      )}
    </main>
  )
}

function CourseView({ course }: { course: Course }) {
  const { state, openSheet, share, patch } = useApp()
  const replanned = state.resultMode === 'replanned'

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="요약" className="flex flex-col gap-4 px-4">
        <p className="flex flex-wrap items-baseline gap-x-2 font-bold tracking-tight tabular-nums">
          <span className="text-[clamp(1.875rem,9vw,2.5rem)] leading-tight">{course.start}</span>
          <span className="text-base font-semibold">출발</span>
          <span className="text-2xl text-muted-foreground" aria-hidden="true">
            {'→'}
          </span>
          <span className="text-[clamp(1.875rem,9vw,2.5rem)] leading-tight text-primary">
            {course.end}
          </span>
          <span className="text-base font-semibold">도착</span>
        </p>
        {course.note ? (
          <p className="-mt-2 text-sm font-medium text-muted-foreground">{course.note}</p>
        ) : null}
        <dl className="grid grid-cols-3 divide-x divide-border border-y border-border py-3">
          <Stat label="예상 이동 시간" value={formatDuration(course.moveMinutes)} />
          <Stat label="예상 도보 시간" value={formatDuration(course.walkMinutes)} />
          <Stat label="머무는 시간" value={formatDuration(course.stayMinutes)} />
        </dl>
      </section>

      {course.showMap ? (
        <section aria-label="간이 지도" className="px-4">
          <RouteMap course={course} />
        </section>
      ) : null}

      <section aria-labelledby={`tt-${course.id}`} className="flex flex-col gap-2 px-4">
        <h2 id={`tt-${course.id}`} className="text-lg font-bold">
          시간표
        </h2>
        <Timeline
          course={course}
          onLegClick={(legIndex) => openSheet({ type: 'segment', courseId: course.id, legIndex })}
        />
      </section>

      <section aria-label="코스 메뉴" className="flex flex-col gap-2 px-4">
        <button
          type="button"
          className={cn(btn.primary, 'w-full')}
          disabled={replanned}
          aria-describedby={replanned ? 'share-disabled' : undefined}
          onClick={() => void share()}
        >
          <Share2Icon className="size-5" aria-hidden="true" />
          링크 공유
        </button>
        {replanned ? (
          <p id="share-disabled" className="text-sm text-muted-foreground">
            현재 위치가 들어 있어 공유할 수 없어요
          </p>
        ) : null}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className={cn(btn.outline, 'px-2')}
            disabled={replanned}
            onClick={() => openSheet({ type: 'reorder' })}
          >
            <ArrowUpDownIcon className="size-5 shrink-0" aria-hidden="true" />
            순서 바꾸기
          </button>
          {replanned ? (
            <button
              type="button"
              className={cn(btn.outline, 'px-2')}
              onClick={() => patch({ resultMode: 'normal', activeCourse: 'fast' })}
            >
              원래 코스 보기
            </button>
          ) : (
            <button
              type="button"
              className={cn(btn.outline, 'px-2')}
              onClick={() => openSheet({ type: 'visited' })}
            >
              <RotateCcwIcon className="size-5 shrink-0" aria-hidden="true" />
              남은 곳 다시 짜기
            </button>
          )}
        </div>
      </section>
    </div>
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
