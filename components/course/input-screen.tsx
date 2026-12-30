'use client'

import Link from 'next/link'
import { ChevronRightIcon, ClipboardPasteIcon, SearchIcon, XIcon } from 'lucide-react'
import { useApp } from './app-state'
import { bigButton, btn, notice, PinBadge } from './bits'
import { findFarAway } from '@/lib/course/far-away'
import { clockTime, formatDuration, PIN_LABEL } from '@/lib/course/format'
import { MAX_PLACES } from '@/lib/course/rules'
import type { CourseInput, PlaceRef } from '@/lib/course/types'
import { findPlanBlocker, PLAN_BLOCKER_REASON } from '@/lib/places/plan-blocker'
import { displayName, kakaoRefs, placeOf, type PlaceStatuses } from '@/lib/places/resolve'
import { cn } from '@/lib/utils'

function departureLabel(departure: CourseInput['departure']) {
  return departure.mode === 'now' ? '지금' : clockTime(departure.minuteOfDay)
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

  const openEndSearch = (kind: 'origin' | 'destination', ref: CourseInput['destination']) =>
    openSheet({
      type: 'search',
      target: { kind },
      query: ref.kind === 'kakao' && isMissing(ref) ? ref.query : undefined,
    })

  return (
    <>
      <main className="flex flex-col gap-7 px-5 pt-7 pb-44">
        <header>
          <h1 className="text-2xl font-bold tracking-tight">한 번에 코스</h1>
        </header>

        {hasUnavailable ? (
          <div role="alert" className={cn(notice, 'flex items-center justify-between gap-3 py-2 pr-2')}>
            <p className="font-semibold break-keep">지금은 장소를 찾을 수 없어요</p>
            <button type="button" className={cn(btn.onNotice, 'shrink-0')} onClick={retryUnavailable}>
              다시 시도
            </button>
          </div>
        ) : null}

        <section aria-labelledby="trip-heading" className="flex flex-col">
          <h2 id="trip-heading" className="sr-only">
            출발과 도착
          </h2>
          <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-3xl bg-card">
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
          <h2 id="places-heading" className="text-xl font-bold tracking-tight">
            가고 싶은 곳{' '}
            <span className="font-semibold text-muted-foreground tabular-nums">
              ({entries.length}/{MAX_PLACES})
            </span>
          </h2>

          <div className="flex flex-col gap-2">
            {full ? (
              <p
                className="flex min-h-12 items-center rounded-xl bg-muted px-4 text-lg text-muted-foreground"
                role="status"
              >
                최대 7곳까지 넣을 수 있어요
              </p>
            ) : (
              <button
                type="button"
                className={cn(btn.secondary, 'justify-start')}
                onClick={() => openSheet({ type: 'search', target: { kind: 'add' } })}
              >
                <SearchIcon className="size-5 text-brown" aria-hidden="true" />
                장소 검색
              </button>
            )}
            <button
              type="button"
              className={cn(btn.secondary, 'justify-start')}
              disabled={full}
              onClick={() => openSheet({ type: 'paste' })}
            >
              <ClipboardPasteIcon className={cn('size-5', !full && 'text-brown')} aria-hidden="true" />
              글 붙여 넣어 AI로 넣기
            </button>
          </div>

          {entries.length === 0 ? (
            <p className="flex min-h-24 items-center justify-center px-4 text-center text-muted-foreground">
              {/* 저장된 내용을 읽기 전에는 비어 있다고 말하지 않는다 */}
              {restored ? '아직 넣은 장소가 없어요' : null}
            </p>
          ) : (
            <ol className="flex flex-col divide-y divide-border">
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
                      className="press flex min-h-17 min-w-0 flex-1 items-center gap-3 rounded-lg py-2.5 text-left hover:bg-muted"
                      onClick={() => openSheet({ type: 'place-settings', placeId })}
                      aria-label={`${[name, `머무는 시간 ${formatDuration(entry.stayMinutes)}`, ...notes].join(', ')}. 설정 열기`}
                    >
                      <span
                        aria-hidden="true"
                        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brown-soft text-sm font-bold text-brown tabular-nums"
                      >
                        {i + 1}
                      </span>
                      <span className="flex min-w-0 flex-col ">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="min-w-0 text-lg font-semibold break-keep wrap-anywhere">{name}</span>
                          <PinBadge pin={entry.pin} />
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          머무는 시간 {formatDuration(entry.stayMinutes)}
                        </span>
                        {missing ? <MissingNote /> : null}
                        {farAway.has(placeId) ? (
                          <span className="font-medium text-foreground">멀리 있는 곳이에요</span>
                        ) : null}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                      aria-label={`${name} 삭제`}
                      onClick={() => removePlace(placeId)}
                    >
                      <XIcon className="size-5" aria-hidden="true" />
                    </button>
                    {missing ? (
                      <button
                        type="button"
                        className={cn(btn.secondary, 'mb-3 ml-10 basis-[calc(100%-2.5rem)]')}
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

        <Link href="/guestbook" className={cn(btn.plain, 'self-center')}>
          방명록
        </Link>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[480px] bg-background px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-9 before:bg-linear-to-t before:from-background before:to-transparent">
        <p id="plan-reason" role="status" className="pb-2 text-center break-keep text-muted-foreground empty:hidden">
          {blocker ? PLAN_BLOCKER_REASON[blocker] : null}
        </p>
        <button
          type="button"
          aria-describedby="plan-reason"
          className={cn(btn.primary, bigButton, 'w-full')}
          disabled={blocker !== null}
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
  return <span className="font-semibold text-destructive">다시 확인 필요</span>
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
        className="flex min-h-14 w-full items-center gap-3 pr-3 pl-5 text-left -outline-offset-3 hover:bg-muted active:bg-muted"
      >
        <span className="w-13 shrink-0 text-muted-foreground">{label}</span>
        <span className="flex min-w-0 flex-1 flex-col py-2">
          <span className={cn('text-lg font-semibold break-keep wrap-anywhere', tabular && 'tabular-nums')}>
            {value}
          </span>
          {missing ? <MissingNote /> : null}
        </span>
        {missing ? <span className="shrink-0 font-semibold">다시 찾기</span> : null}
        <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
    </li>
  )
}
