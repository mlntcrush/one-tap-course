'use client'

import { useEffect, useRef, useState } from 'react'
import { ExternalLinkIcon, LocateFixedIcon } from 'lucide-react'
import { useApp, useDraft, useSheet } from '../app-state'
import { btn, LastTrainNotice, PinBadge, TaxiBadge } from '../bits'
import { PlaceSearchPanel } from '../place-search'
import { Sheet } from '../sheet'
import { ChoiceOption } from './input-sheets'
import { Checkbox } from '@/components/ui/checkbox'
import { formatDuration, fullTime, LEG_LABEL } from '@/lib/course/format'
import type { ResolvedPlace } from '@/lib/course/types'
import { findCurrentLocation } from '@/lib/places/current-location'
import { kakaoRouteUrl } from '@/lib/places/kakao-map-url'
import { cn } from '@/lib/utils'

/* B-1 */
export function SegmentSheet() {
  const { open, sheet, close } = useSheet('segment')
  const { courses } = useApp()
  const course = courses.find((c) => c.kind === sheet?.kind)
  const i = sheet?.legIndex ?? 0
  const leg = course?.schedule.legs[i]
  const from = course?.stops[i]
  const to = course?.stops[i + 1]
  if (!leg || !from || !to) return null

  return (
    <Sheet
      open={open}
      onClose={close}
      title={`${from.place.name} → ${to.place.name}`}
      footer={
        <a
          href={kakaoRouteUrl(from.place, to.place, leg.mode)}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(btn.outline, 'flex-1')}
        >
          <ExternalLinkIcon className="size-5" aria-hidden="true" />
          카카오맵에서 열기
        </a>
      }
    >
      <div className="flex flex-col gap-4">
        <dl className="flex flex-col divide-y divide-border border-y border-border">
          <Row label="이동 수단">{leg.mode === 'taxi' ? <TaxiBadge /> : LEG_LABEL[leg.mode]}</Row>
          <Row label="예상 시간">{formatDuration(leg.minutes)}</Row>
          {leg.mode === 'transit' ? (
            <Row label="그중 도보">예상 {formatDuration(leg.walkMinutes)}</Row>
          ) : null}
          <Row label="출발 시각">{fullTime(from.leaveAt)}</Row>
          <Row label="도착 시각">{fullTime(to.arriveAt)}</Row>
        </dl>
        {leg.checkLastTrain ? <LastTrainNotice /> : null}
        {leg.mode === 'taxi' ? (
          <p className="text-base leading-relaxed">대중교통으로 가기 어렵다고 표시한 구간이에요</p>
        ) : null}
        {from.place.placeId === null ? (
          <p className="text-base leading-relaxed">
            현재 위치는 카카오맵에 넘기지 않아요. 카카오맵에는 도착지만 열려요
          </p>
        ) : null}
        <p className="text-sm leading-relaxed text-muted-foreground">
          거리로 추정한 시간이에요. 실제 노선은 카카오맵에서 확인하세요
        </p>
      </div>
    </Sheet>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-4 py-2">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-base font-semibold tabular-nums">{children}</dd>
    </div>
  )
}

/** 확정한 코스의 장소들. 방문하는 차례다. */
function useConfirmedVisits() {
  return useApp().activePlan?.stops.filter((stop) => stop.kind === 'place') ?? []
}

/* B-4 */
export function VisitedSheet() {
  const { open, close } = useSheet('visited')
  const { openSheet, visitedIds, toggleVisited, replanFrom } = useApp()
  const visits = useConfirmedVisits()
  const isVisited = (place: ResolvedPlace) => place.placeId !== null && visitedIds.includes(place.placeId)
  const nothingLeft = visits.every((stop) => isVisited(stop.place))

  const [locating, setLocating] = useState(false)
  const latest = useRef(0)
  // 기다리는 동안 닫으면 늦게 온 위치를 버린다
  useEffect(() => {
    if (open) return
    latest.current += 1
    setLocating(false)
  }, [open])

  const locate = async () => {
    latest.current += 1
    const mine = latest.current
    setLocating(true)
    const here = await findCurrentLocation(navigator.geolocation)
    if (mine !== latest.current) return
    if (!here) {
      openSheet({ type: 'no-location' })
      return
    }
    replanFrom(here)
    window.scrollTo({ top: 0 })
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title="다녀온 곳을 체크해 주세요"
      description={
        <span className="inline-flex items-center gap-1.5">
          <LocateFixedIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
          현재 위치는 이 계산에만 써요
        </span>
      }
      footer={
        <div className="flex flex-1 flex-col gap-2">
          <p id="nothing-left" role="status" className="text-center text-sm text-muted-foreground empty:hidden">
            {nothingLeft ? '남은 곳이 없어요' : null}
          </p>
          <button
            type="button"
            aria-describedby="nothing-left"
            className={btn.primary}
            disabled={nothingLeft || locating}
            onClick={() => void locate()}
          >
            {locating ? '현재 위치를 찾고 있어요' : '현재 위치에서 다시 짜기'}
          </button>
        </div>
      }
    >
      <ul className="flex flex-col divide-y divide-border border-y border-border">
        {visits.map(({ place, mark, pin }) => {
          const id = `visited-${place.placeId}`
          const on = isVisited(place)
          return (
            <li key={place.placeId}>
              <label htmlFor={id} className="flex min-h-14 cursor-pointer items-center gap-3 py-2">
                <Checkbox
                  id={id}
                  checked={on}
                  disabled={locating}
                  onCheckedChange={(checked) => place.placeId && toggleVisited(place.placeId, checked)}
                  className="size-6 rounded-md [&_svg]:size-4"
                />
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      'text-base font-semibold break-keep wrap-anywhere',
                      on && 'text-muted-foreground line-through',
                    )}
                  >
                    {mark}. {place.name}
                  </span>
                  <PinBadge pin={pin} />
                  {on ? <span className="text-sm text-muted-foreground">다녀왔어요</span> : null}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}

/* B-5 */
export function NoLocationSheet() {
  const { open, close } = useSheet('no-location')
  const { replanFrom } = useApp()
  const visits = useConfirmedVisits()
  const [pick, setPick] = useDraft<ResolvedPlace | null>(open, () => null)

  return (
    <Sheet
      open={open}
      onClose={close}
      title="위치를 알 수 없어요"
      description="지금 있는 곳을 골라 주세요"
      footer={
        <button
          type="button"
          className={cn(btn.primary, 'flex-1')}
          disabled={!pick}
          onClick={() => {
            if (pick) replanFrom(pick)
            window.scrollTo({ top: 0 })
          }}
        >
          여기서 다시 짜기
        </button>
      }
    >
      <div className="flex flex-col gap-5">
        <PlaceSearchPanel selectedId={pick?.placeId ?? null} onChoose={(place) => setPick(place)} />
        <fieldset className="flex flex-col gap-2">
          <legend className="pb-2 text-sm font-semibold text-muted-foreground">코스에 넣은 장소</legend>
          {visits.map(({ place }) => (
            <ChoiceOption
              key={place.placeId}
              name="here"
              checked={pick?.placeId === place.placeId}
              onChange={() => setPick(place)}
              className="justify-start text-left break-keep"
              label={place.name}
            />
          ))}
        </fieldset>
      </div>
    </Sheet>
  )
}
