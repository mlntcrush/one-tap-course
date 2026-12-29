'use client'

import { ChevronRightIcon, ClipboardPasteIcon, SearchIcon, XIcon } from 'lucide-react'
import { useApp } from './app-state'
import { btn, PinBadge } from './bits'
import { findFarAway } from '@/lib/course/far-away'
import { MAX_PLACES } from '@/lib/course/rules'
import type { CourseInput, PlaceRef } from '@/lib/course/types'
import { formatDuration, PIN_LABEL } from '@/lib/mock-data'
import { findPlanBlocker, PLAN_BLOCKER_REASON } from '@/lib/places/plan-blocker'
import { displayName, kakaoRefs, placeOf, type PlaceStatuses } from '@/lib/places/resolve'
import { cn } from '@/lib/utils'

/**
 * 3단계에서 계산을 연결하면 지운다. 그 전에는 "코스 짜기"가 예시 코스를 보여주므로 꺼 둔다.
 */
const PLANNING_READY: boolean = false

function departureLabel(departure: CourseInput['departure']) {
  if (departure.mode === 'now') return '지금'
  const twoDigits = (n: number) => String(n).padStart(2, '0')
  return `${twoDigits(Math.floor(departure.minuteOfDay / 60))}:${twoDigits(departure.minuteOfDay % 60)}`
}

/** 멀리 있는 곳의 장소 ID. 확인하는 동안에는 표시가 바뀌지 않게 기다리고, 확인된 곳끼리만 비교한다. */
function farAwayIds({ entries }: CourseInput, places: PlaceStatuses): Set<string> {
  const isChecking = entries.some((e) => (places[e.ref.placeId]?.status ?? 'checking') === 'checking')
  if (isChecking) return new Set()
  const found = entries.flatMap((e) => placeOf(e.ref, places) ?? [])
  const flags = findFarAway(found)
  return new Set(found.flatMap((p, i) => (flags[i] && p.placeId ? [p.placeId] : [])))
}

export function InputScreen() {
  const { state, openSheet, planCourse, removePlace, retryUnavailable } = useApp()
  const { input, places, restored } = state
  const { origin, destination, departure, entries } = input
  const full = entries.length >= MAX_PLACES
  const farAway = farAwayIds(input, places)
  const isMissing = (ref: PlaceRef) => ref.kind === 'kakao' && places[ref.placeId]?.status === 'missing'
  const hasUnavailable = kakaoRefs(input).some((ref) => places[ref.placeId]?.status === 'unavailable')

  const blocker = findPlanBlocker(input, places)
  const disabledReason = blocker
    ? PLAN_BLOCKER_REASON[blocker]
    : PLANNING_READY
      ? null
      : '코스 짜기는 준비 중이에요'

  const openEndSearch = (kind: 'origin' | 'destination', ref: CourseInput['destination']) =>
    openSheet({
      type: 'search',
      target: { kind },
      query: ref.kind === 'kakao' && isMissing(ref) ? ref.query : undefined,
    })

  return (
    <>
      <main className="flex flex-col gap-7 px-4 pt-6 pb-40">
        <header>
          <h1 className="text-2xl font-bold tracking-tight">한 번에 코스</h1>
        </header>

        {hasUnavailable ? (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-muted py-2 pr-2 pl-4">
            <p className="text-base font-semibold">지금은 장소를 찾을 수 없어요</p>
            <button type="button" className={cn(btn.outline, 'shrink-0')} onClick={retryUnavailable}>
              다시 시도
            </button>
          </div>
        ) : null}

        <section aria-labelledby="trip-heading" className="flex flex-col">
          <h2 id="trip-heading" className="sr-only">
            출발과 도착
          </h2>
          <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border">
            <TripRow
              label="출발지"
              value={displayName(origin, places)}
              missing={isMissing(origin)}
              onClick={() => openEndSearch('origin', origin)}
            />
            <TripRow
              label="목적지"
              value={
                destination.kind === 'same-as-origin' ? '출발지와 같음' : displayName(destination, places)
              }
              missing={destination.kind !== 'same-as-origin' && isMissing(destination)}
              onClick={() => openEndSearch('destination', destination)}
            />
            <TripRow
              label="출발"
              value={departureLabel(departure)}
              tabular
              onClick={() => openSheet({ type: 'departure' })}
            />
          </ul>
        </section>

        <section aria-labelledby="places-heading" className="flex flex-col gap-3">
          <h2 id="places-heading" className="text-lg font-bold">
            가고 싶은 곳{' '}
            <span className="font-semibold text-muted-foreground tabular-nums">
              ({entries.length}/{MAX_PLACES})
            </span>
          </h2>

          <div className="flex flex-col gap-2">
            {full ? (
              <p
                className="flex min-h-12 items-center rounded-xl bg-muted px-4 text-base text-muted-foreground"
                role="status"
              >
                최대 7곳까지 넣을 수 있어요
              </p>
            ) : (
              <button
                type="button"
                className={cn(btn.outline, 'justify-start')}
                onClick={() => openSheet({ type: 'search', target: { kind: 'add' } })}
              >
                <SearchIcon className="size-5 text-primary" aria-hidden="true" />
                장소 검색
              </button>
            )}
            {/* 6단계에서 켠다. 7곳을 채웠을 때 끄는 것(IN-9)도 그때 함께 넣는다. */}
            <button type="button" className={cn(btn.outline, 'justify-start')} disabled>
              <ClipboardPasteIcon className="size-5" aria-hidden="true" />
              글 붙여 넣어 AI로 넣기
              <span className="ml-auto text-sm font-medium">준비 중</span>
            </button>
          </div>

          {entries.length === 0 ? (
            <p className="flex min-h-24 items-center justify-center rounded-2xl border border-dashed border-input px-4 text-center text-base text-muted-foreground">
              {/* 저장된 내용을 읽기 전에는 비어 있다고 말하지 않는다 */}
              {restored ? '아직 넣은 장소가 없어요' : null}
            </p>
          ) : (
            <ol className="flex flex-col divide-y divide-border border-y border-border">
              {entries.map((entry, i) => {
                const { placeId, query } = entry.ref
                const name = displayName(entry.ref, places)
                const missing = isMissing(entry.ref)
                const notes = [
                  entry.pin === 'none' ? null : PIN_LABEL[entry.pin],
                  missing ? '다시 확인 필요' : null,
                  farAway.has(placeId) ? '멀리 있는 곳이에요' : null,
                ].filter((note) => note !== null)
                return (
                  <li key={placeId} className="flex flex-wrap items-center gap-x-1">
                    <button
                      type="button"
                      className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2 text-left hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      onClick={() => openSheet({ type: 'place-settings', placeId })}
                      aria-label={`${[name, `머무는 시간 ${formatDuration(entry.stayMinutes)}`, ...notes].join(', ')}. 설정 열기`}
                    >
                      <span
                        aria-hidden="true"
                        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground tabular-nums"
                      >
                        {i + 1}
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="min-w-0 text-base font-semibold break-keep wrap-anywhere">{name}</span>
                          <PinBadge pin={entry.pin} />
                        </span>
                        <span className="text-sm text-muted-foreground tabular-nums">
                          머무는 시간 {formatDuration(entry.stayMinutes)}
                        </span>
                        {missing ? <MissingNote /> : null}
                        {farAway.has(placeId) ? (
                          <span className="text-sm font-medium text-foreground">멀리 있는 곳이에요</span>
                        ) : null}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      aria-label={`${name} 삭제`}
                      onClick={() => removePlace(placeId)}
                    >
                      <XIcon className="size-5" aria-hidden="true" />
                    </button>
                    {missing ? (
                      <button
                        type="button"
                        className={cn(btn.outline, 'mb-3 ml-10 basis-[calc(100%-2.5rem)]')}
                        aria-label={`${name} 다시 찾기`}
                        onClick={() =>
                          openSheet({ type: 'search', target: { kind: 'replace', placeId }, query })
                        }
                      >
                        다시 찾기
                      </button>
                    ) : null}
                  </li>
                )
              })}
            </ol>
          )}
        </section>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[480px] border-t border-border bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <p id="plan-reason" role="status" className="pb-2 text-center text-sm text-muted-foreground empty:hidden">
          {disabledReason}
        </p>
        <button
          type="button"
          aria-describedby="plan-reason"
          className={cn(btn.primary, 'min-h-14 w-full text-lg font-bold')}
          disabled={blocker !== null || !PLANNING_READY}
          onClick={() => {
            planCourse()
            window.scrollTo({ top: 0 })
          }}
        >
          코스 짜기
        </button>
      </div>
    </>
  )
}

function MissingNote() {
  return <span className="text-sm font-semibold text-destructive">다시 확인 필요</span>
}

function TripRow({
  label,
  value,
  missing,
  onClick,
  tabular,
}: {
  label: string
  value: string
  missing?: boolean
  onClick: () => void
  tabular?: boolean
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-14 w-full items-center gap-3 px-4 text-left hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <span className="w-14 shrink-0 text-sm text-muted-foreground">{label}</span>
        <span className="flex min-w-0 flex-1 flex-col py-2">
          <span className={cn('text-base font-semibold wrap-anywhere', tabular && 'tabular-nums')}>
            {value}
          </span>
          {missing ? <MissingNote /> : null}
        </span>
        {missing ? <span className="shrink-0 text-base font-semibold">다시 찾기</span> : null}
        <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
    </li>
  )
}
