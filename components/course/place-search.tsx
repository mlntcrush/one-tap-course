'use client'

import { useEffect, useRef, useState } from 'react'
import { CheckIcon, SearchIcon } from 'lucide-react'
import { useApp } from './app-state'
import { btn } from './bits'
import type { FoundPlace } from '@/lib/places/search'
import { cn } from '@/lib/utils'

const NONE_TAKEN = new Set<string>()

/** 마지막으로 누른 검색. `query`는 그때의 검색어이고, 칸에 쓰는 중인 글자와 다를 수 있다. */
type SearchState = {
  query: string
  places: FoundPlace[]
  /** 다음에 부를 쪽. 더 없으면 null */
  nextPage: number | null
  status: 'loading' | 'done' | 'unavailable'
}

/** 카카오 장소 검색 칸과 결과. "검색"을 눌렀을 때만 찾는다. PRD IN-4. */
export function PlaceSearchPanel({
  initialQuery = '',
  searchAtOnce = false,
  hint,
  taken = NONE_TAKEN,
  selectedId,
  onChoose,
  children,
}: {
  initialQuery?: string
  /** 열자마자 `initialQuery`로 찾는다. 사용자가 이미 찾아 달라고 누른 경우에만 쓴다. */
  searchAtOnce?: boolean
  /** 검색하기 전에 보여줄 안내 */
  hint?: string
  /** 이미 넣어서 고를 수 없는 장소의 ID */
  taken?: Set<string>
  selectedId: string | null
  /** `query`는 이 결과를 받은 검색어다. 쓰는 중인 글자와 다를 수 있다. */
  onChoose: (place: FoundPlace, query: string) => void
  /** 검색 칸과 결과 사이에 둘 것 */
  children?: React.ReactNode
}) {
  const { search } = useApp()
  const [text, setText] = useState(initialQuery)
  const [found, setFound] = useState<SearchState | null>(null)
  const latest = useRef(0)

  const run = async (query: string, page: number, before: FoundPlace[]) => {
    latest.current += 1
    const mine = latest.current
    setFound({ query, places: before, nextPage: page, status: 'loading' })
    const result = await search(query, page)
    if (mine !== latest.current) return // 그사이 다른 말로 다시 찾았다
    if (result.status === 'unavailable') {
      setFound({ query, places: before, nextPage: page, status: 'unavailable' })
      return
    }
    const more = result.status === 'found' ? result.places : []
    const known = new Set(before.map((p) => p.placeId))
    setFound({
      query,
      places: [...before, ...more.filter((p) => !known.has(p.placeId))],
      nextPage: result.status === 'found' && result.hasMore ? page + 1 : null,
      status: 'done',
    })
  }

  const startedAtOnce = useRef(false)
  useEffect(() => {
    if (!searchAtOnce || startedAtOnce.current) return
    startedAtOnce.current = true
    void run(initialQuery, 1, [])
  })

  const query = text.trim()
  const loading = found?.status === 'loading'
  const places = found?.places ?? []
  const names = places.map((p) => p.name)
  const hasSameName = new Set(names).size < names.length

  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!query) return
          // 휴대폰 자판이 결과를 가리지 않게 내린다
          if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
          void run(query, 1, [])
        }}
      >
        <label className="relative block min-w-0 flex-1">
          <span className="sr-only">장소 이름</span>
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="장소 이름을 입력하세요"
            className="h-12 w-full rounded-xl border border-input bg-background pr-3 pl-10 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
            enterKeyHint="search"
          />
        </label>
        <button
          type="submit"
          className={cn(btn.primary, 'shrink-0')}
          disabled={!query || (loading && query === found?.query)}
        >
          검색
        </button>
      </form>

      {children}

      <div aria-live="polite" className="empty:hidden">
        {!found ? (
          hint ? <p className="py-6 text-center text-base text-muted-foreground">{hint}</p> : null
        ) : found.status === 'done' && places.length === 0 ? (
          <p className="rounded-xl bg-muted px-4 py-3 text-base">
            <span className="block font-semibold">찾는 장소가 없어요</span>
            <span className="block text-sm text-muted-foreground">다른 이름으로 찾아보세요</span>
          </p>
        ) : hasSameName ? (
          <p className="rounded-xl bg-muted px-4 py-3 text-sm text-foreground">
            이름이 같은 곳이 있어요. 주소를 확인해 주세요
          </p>
        ) : null}
      </div>

      {places.length > 0 ? (
        <ul aria-label="검색 결과" className="flex flex-col divide-y divide-border">
          {places.map((place) => (
            <PlaceRow
              key={place.placeId}
              place={place}
              added={taken.has(place.placeId)}
              selected={place.placeId === selectedId}
              onChoose={() => found && onChoose(place, found.query)}
            />
          ))}
        </ul>
      ) : null}

      {loading ? (
        <p role="status" className="py-3 text-center text-base text-muted-foreground">
          찾고 있어요
        </p>
      ) : found?.status === 'unavailable' ? (
        <div role="alert" className="flex flex-col gap-3 rounded-xl bg-muted p-4">
          <p className="text-base font-semibold">지금은 장소를 찾을 수 없어요</p>
          <button
            type="button"
            className={btn.outline}
            onClick={() => void run(found.query, found.nextPage ?? 1, found.places)}
          >
            다시 시도
          </button>
        </div>
      ) : found?.nextPage ? (
        <button
          type="button"
          className={btn.outline}
          onClick={() => void run(found.query, found.nextPage ?? 1, found.places)}
        >
          더 보기
        </button>
      ) : null}
    </div>
  )
}

export function SelectedMark() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary">
      <CheckIcon className="size-4" aria-hidden="true" />
      선택됨
    </span>
  )
}

function PlaceRow({
  place,
  added,
  selected,
  onChoose,
}: {
  place: FoundPlace
  added: boolean
  selected: boolean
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
          <span className="text-base font-semibold">{place.name}</span>
          <span className="text-sm text-muted-foreground">주소: {place.address}</span>
        </span>
        {added ? (
          <span className="shrink-0 text-sm font-medium text-muted-foreground">이미 넣음</span>
        ) : selected ? (
          <SelectedMark />
        ) : null}
      </button>
    </li>
  )
}
