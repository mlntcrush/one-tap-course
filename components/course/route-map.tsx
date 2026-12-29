import { StopDot } from './bits'
import { layoutPins, PIN_AREA, placeLabels } from '@/lib/course/map-layout'
import type { Course } from '@/lib/course/trip'
import { cn } from '@/lib/utils'

export function RouteMap({ course }: { course: Course }) {
  const { stops, schedule } = course
  // 출발지로 돌아오면(둘 다 S) 핀을 하나만 둔다
  const returns = stops[0].mark === stops[stops.length - 1].mark
  const pinned = returns ? stops.slice(0, -1) : stops
  const spots = layoutPins(pinned.map((stop) => stop.place))
  const labels = placeLabels(
    spots,
    pinned.map((stop) => stop.place.name),
  )
  const pins = spots.map(({ x, y }) => ({
    x: (x / PIN_AREA.width) * 100,
    y: (y / PIN_AREA.height) * 100,
  }))
  const pinOf = (stopIndex: number) => pins[stopIndex % pins.length]

  const order = stops.map((s) => s.place.name).join(', ')

  return (
    <figure className="flex flex-col gap-2">
      <div
        role="img"
        aria-label={`간이 지도: ${order} 순서로 이동해요`}
        className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border bg-muted/60"
      >
        <div className="absolute inset-x-[11%] inset-y-[12%]">
          <svg
            className="absolute inset-0 size-full overflow-visible"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {schedule.legs.map((leg, i) => {
              const a = pinOf(i)
              const b = pinOf(i + 1)
              return (
                <line
                  key={i}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={leg.mode === 'taxi' ? 'var(--caution)' : 'var(--primary)'}
                  strokeWidth={4}
                  strokeLinecap="round"
                  strokeDasharray={leg.mode === 'walk' ? '1 7' : undefined}
                  vectorEffect="non-scaling-stroke"
                />
              )
            })}
          </svg>
          {pinned.map((stop, i) => {
            const pin = pins[i]
            const label = labels[i]
            return (
              <div
                key={i}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                aria-hidden="true"
              >
                <StopDot kind={stop.kind} label={stop.mark} size="sm" />
                {label ? (
                  <span
                    className={cn(
                      'absolute max-w-28 truncate rounded bg-background/90 px-1 text-xs font-semibold text-foreground',
                      label.side === 'below' ? 'top-full mt-0.5' : 'bottom-full mb-0.5',
                      label.align === 'right' && 'right-0',
                      label.align === 'left' && 'left-0',
                      label.align === 'center' && 'left-1/2 -translate-x-1/2',
                    )}
                  >
                    {stop.place.name}
                  </span>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>
      <figcaption className="text-xs text-muted-foreground">
        위치를 단순하게 나타낸 그림이에요. 실제 거리와 다를 수 있어요.
      </figcaption>
    </figure>
  )
}
