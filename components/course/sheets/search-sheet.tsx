'use client'

import { useState } from 'react'
import { CheckIcon, SearchIcon } from 'lucide-react'
import { useApp, useSheet } from '../app-state'
import { Sheet } from '../sheet'
import { PLACES, REGIONS, SAME_AS_ORIGIN, type Place } from '@/lib/mock-data'
import { cn } from '@/lib/utils'

const TITLES = { place: '장소 검색', origin: '출발지 고르기', destination: '목적지 고르기' }

const normalize = (s: string) => s.replace(/\s+/g, '').toLowerCase()

export function SearchSheet() {
  const { open, sheet, close } = useSheet('search')
  const target = sheet?.target ?? 'place'
  return (
    <Sheet open={open} onClose={close} title={TITLES[target]}>
      {sheet ? <SearchBody key={`${target}-${sheet.query ?? ''}`} target={target} initialQuery={sheet.query ?? ''} /> : null}
    </Sheet>
  )
}

function SearchBody({ target, initialQuery }: { target: 'place' | 'origin' | 'destination'; initialQuery: string }) {
  const { state, patch, addPlace, closeSheet } = useApp()
  const [query, setQuery] = useState(initialQuery)

  const q = normalize(query)
  const matches = q ? PLACES.filter((p) => normalize(p.name + (p.branch ?? '')).includes(q)) : PLACES
  const noResult = q.length > 0 && matches.length === 0
  const shown = noResult ? PLACES : matches
  const nameCounts = matches.reduce<Record<string, number>>((acc, p) => {
    acc[p.name] = (acc[p.name] ?? 0) + 1
    return acc
  }, {})
  const duplicateName = q ? Object.entries(nameCounts).find(([, n]) => n > 1) : undefined

  const addedIds = new Set(state.places.map((e) => e.placeId))

  const choose = (placeId: string) => {
    if (target === 'origin') patch({ origin: placeId, sheet: null })
    else if (target === 'destination') patch({ destination: placeId, sheet: null })
    else {
      addPlace(placeId)
      closeSheet()
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <label className="relative block">
        <span className="sr-only">장소 이름</span>
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="장소 이름을 입력해 주세요"
          className="h-12 w-full rounded-xl border border-input bg-background pr-3 pl-10 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
          enterKeyHint="search"
        />
      </label>

      <div aria-live="polite" className="empty:hidden">
        {noResult ? (
          <p className="rounded-xl bg-muted px-4 py-3 text-sm text-foreground">
            지금은 샘플 장소만 고를 수 있어요
          </p>
        ) : duplicateName ? (
          <p className="rounded-xl bg-muted px-4 py-3 text-sm text-foreground">
            이름이 같은 곳이 {duplicateName[1]}곳 있어요. 주소로 골라 주세요
          </p>
        ) : null}
      </div>

      {target === 'destination' && !q ? (
        <button
          type="button"
          onClick={() => choose(SAME_AS_ORIGIN)}
          className="flex min-h-12 items-center justify-between rounded-xl border border-input px-4 text-left text-base font-semibold hover:bg-muted"
        >
          출발지와 같음
          {state.destination === SAME_AS_ORIGIN ? (
            <span className="inline-flex items-center gap-1 text-sm text-primary">
              <CheckIcon className="size-4" aria-hidden="true" />
              선택됨
            </span>
          ) : null}
        </button>
      ) : null}

      {REGIONS.map((region) => {
        const items = shown.filter((p) => p.region === region)
        if (items.length === 0) return null
        return (
          <section key={region} aria-label={region} className="flex flex-col">
            <h3 className="pb-1 text-sm font-semibold text-muted-foreground">{region}</h3>
            <ul className="flex flex-col divide-y divide-border">
              {items.map((p) => (
                <PlaceRow
                  key={p.id}
                  place={p}
                  added={target === 'place' && addedIds.has(p.id)}
                  selected={
                    (target === 'origin' && state.origin === p.id) ||
                    (target === 'destination' && state.destination === p.id)
                  }
                  showAddress={!!duplicateName && duplicateName[0] === p.name}
                  onChoose={() => choose(p.id)}
                />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function PlaceRow({
  place,
  added,
  selected,
  showAddress,
  onChoose,
}: {
  place: Place
  added: boolean
  selected: boolean
  showAddress: boolean
  onChoose: () => void
}) {
  return (
    <li>
      <button
        type="button"
        disabled={added}
        onClick={onChoose}
        className={cn(
          'flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:hover:bg-transparent',
          added && 'opacity-50',
        )}
      >
        <span className="flex min-w-0 flex-col">
          <span className="text-base font-semibold">
            {place.name}
            {place.branch ? <span className="font-normal text-muted-foreground"> {place.branch}</span> : null}
          </span>
          <span className={cn('text-sm text-muted-foreground', showAddress && 'font-medium text-foreground')}>
            {place.address}
          </span>
        </span>
        {added ? (
          <span className="shrink-0 text-sm font-medium text-muted-foreground">이미 넣음</span>
        ) : selected ? (
          <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary">
            <CheckIcon className="size-4" aria-hidden="true" />
            선택됨
          </span>
        ) : null}
      </button>
    </li>
  )
}
