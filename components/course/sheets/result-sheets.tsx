'use client'

import { ExternalLinkIcon, LocateFixedIcon } from 'lucide-react'
import { useApp, useDraft, useSheet } from '../app-state'
import { btn, LastTrainNotice, PinBadge, TaxiBadge } from '../bits'
import { Sheet } from '../sheet'
import { ChoiceOption } from './input-sheets'
import { Checkbox } from '@/components/ui/checkbox'
import { formatDuration, fullTime, LEG_LABEL } from '@/lib/course/format'
import {
  COURSES,
  getPlace,
  PLACES,
  REGIONS,
  VISITED_DEFAULT,
} from '@/lib/mock-data'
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

/* B-4 */
const VISIT_LIST = COURSES.fast.stops.filter((s) => s.kind === 'place')

export function VisitedSheet() {
  const { open, close } = useSheet('visited')
  const { patch } = useApp()
  const [checked, setChecked] = useDraft<string[]>(open, () =>
    VISIT_LIST.filter((s) => VISITED_DEFAULT.includes(s.mapKey ?? '')).map((s) => s.name),
  )

  return (
    <Sheet
      open={open}
      onClose={close}
      title="다녀온 곳을 골라 주세요"
      description={
        <span className="inline-flex items-center gap-1.5">
          <LocateFixedIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
          현재 위치는 이 계산에만 써요
        </span>
      }
      footer={
        <button
          type="button"
          className={cn(btn.primary, 'flex-1')}
          onClick={() => patch({ sheet: null })}
        >
          현재 위치에서 다시 짜기
        </button>
      }
    >
      <ul className="flex flex-col divide-y divide-border border-y border-border">
        {VISIT_LIST.map((s) => {
          const id = `visited-${s.mapKey}`
          const on = checked.includes(s.name)
          return (
            <li key={s.name}>
              <label htmlFor={id} className="flex min-h-14 cursor-pointer items-center gap-3 py-2">
                <Checkbox
                  id={id}
                  checked={on}
                  onCheckedChange={(v) =>
                    setChecked((l) => (v ? [...l, s.name] : l.filter((x) => x !== s.name)))
                  }
                  className="size-6 rounded-md [&_svg]:size-4"
                />
                <span className="flex flex-wrap items-center gap-2">
                  <span className={cn('text-base font-semibold', on && 'text-muted-foreground line-through')}>
                    {s.name}
                  </span>
                  {s.pin ? <PinBadge pin={s.pin} /> : null}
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
  const { patch } = useApp()
  const [pick, setPick] = useDraft<string | null>(open, () => null)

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
          onClick={() => patch({ sheet: null })}
        >
          여기서 다시 짜기
        </button>
      }
    >
      <fieldset className="flex flex-col gap-4">
        <legend className="sr-only">지금 있는 곳</legend>
        {REGIONS.map((region) => {
          const items = PLACES.filter((p) => p.region === region)
          return (
            <div key={region} className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-muted-foreground">{region}</p>
              <div className="grid grid-cols-2 gap-2">
                {items.map((p) => (
                  <ChoiceOption
                    key={p.id}
                    name="here"
                    checked={pick === p.id}
                    onChange={() => setPick(p.id)}
                    className="justify-start px-3 text-left break-keep"
                    label={getPlace(p.id)?.branch ? `${p.name} ${p.branch}` : p.name}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </fieldset>
    </Sheet>
  )
}
