'use client'

import { ChevronRightIcon, ClipboardPasteIcon, SearchIcon, XIcon } from 'lucide-react'
import { useApp, type Departure } from './app-state'
import { btn, PinBadge } from './bits'
import {
  formatDuration,
  getPlace,
  MAX_PLACES,
  placeLabel,
  SAME_AS_ORIGIN,
} from '@/lib/mock-data'
import { cn } from '@/lib/utils'

export function departureLabel(d: Departure) {
  if (d.mode === 'now') return '지금'
  return `${String(d.hour).padStart(2, '0')}:${String(d.minute).padStart(2, '0')}`
}

export function InputScreen() {
  const { state, openSheet, planCourse, removePlace } = useApp()
  const { places, origin, destination, departure } = state
  const full = places.length >= MAX_PLACES
  const originName = getPlace(origin) ? placeLabel(getPlace(origin)!) : origin
  const destName =
    destination === SAME_AS_ORIGIN
      ? '출발지와 같음'
      : getPlace(destination)
        ? placeLabel(getPlace(destination)!)
        : destination

  return (
    <>
      <main className="flex flex-col gap-7 px-4 pt-6 pb-32">
        <header>
          <h1 className="text-2xl font-bold tracking-tight">한 번에 코스</h1>
        </header>

        <section aria-labelledby="trip-heading" className="flex flex-col">
          <h2 id="trip-heading" className="sr-only">
            출발과 도착
          </h2>
          <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border">
            <TripRow
              label="출발지"
              value={originName}
              onClick={() => openSheet({ type: 'search', target: 'origin' })}
            />
            <TripRow
              label="목적지"
              value={destName}
              onClick={() => openSheet({ type: 'search', target: 'destination' })}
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
              ({places.length}/{MAX_PLACES})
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
                onClick={() => openSheet({ type: 'search', target: 'place' })}
              >
                <SearchIcon className="size-5 text-primary" aria-hidden="true" />
                장소 검색
              </button>
            )}
            <button
              type="button"
              className={cn(btn.outline, 'justify-start')}
              disabled={full}
              onClick={() => openSheet({ type: 'paste' })}
            >
              <ClipboardPasteIcon
                className={cn('size-5', full ? 'text-muted-foreground' : 'text-primary')}
                aria-hidden="true"
              />
              글 붙여 넣어 AI로 넣기
            </button>
          </div>

          {places.length === 0 ? (
            <p className="flex min-h-24 items-center justify-center rounded-2xl border border-dashed border-input px-4 text-center text-base text-muted-foreground">
              아직 넣은 장소가 없어요
            </p>
          ) : (
            <ol className="flex flex-col divide-y divide-border border-y border-border">
              {places.map((entry, i) => {
                const p = getPlace(entry.placeId)
                const name = p ? placeLabel(p) : entry.placeId
                return (
                  <li key={entry.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2 text-left hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      onClick={() => openSheet({ type: 'place-settings', entryId: entry.id })}
                      aria-label={`${name}, 머무는 시간 ${formatDuration(entry.stayMinutes)}${entry.pin === 'last' ? ', 마지막 고정' : entry.pin === 'first' ? ', 처음 고정' : ''}. 설정 열기`}
                    >
                      <span
                        aria-hidden="true"
                        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground tabular-nums"
                      >
                        {i + 1}
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-base font-semibold break-keep">{name}</span>
                          <PinBadge pin={entry.pin} />
                        </span>
                        <span className="text-sm text-muted-foreground tabular-nums">
                          머무는 시간 {formatDuration(entry.stayMinutes)}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      aria-label={`${name} 삭제`}
                      onClick={() => removePlace(entry.id)}
                    >
                      <XIcon className="size-5" aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ol>
          )}
        </section>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[480px] border-t border-border bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <button
          type="button"
          className={cn(btn.primary, 'min-h-14 w-full text-lg font-bold')}
          disabled={places.length === 0}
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

function TripRow({
  label,
  value,
  onClick,
  tabular,
}: {
  label: string
  value: string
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
        <span className={cn('min-w-0 flex-1 text-base font-semibold', tabular && 'tabular-nums')}>
          {value}
        </span>
        <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
    </li>
  )
}
