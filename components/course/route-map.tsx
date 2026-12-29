import { StopDot, stopMark } from './bits'
import { MAP_POINTS, type Course, type StopKind } from '@/lib/mock-data'
import { cn } from '@/lib/utils'

type Pin = { key: string; x: number; y: number; kind: StopKind; mark: string; name: string }

export function RouteMap({ course }: { course: Course }) {
  const pins = new Map<string, Pin>()
  const points: { x: number; y: number }[] = []
  let placeNo = 0

  course.stops.forEach((stop) => {
    if (stop.kind === 'place') placeNo += 1
    if (!stop.mapKey) return
    const pt = MAP_POINTS[stop.mapKey]
    if (!pt) return
    points.push(pt)
    const existing = pins.get(stop.mapKey)
    if (existing) {
      if (existing.kind === 'origin' && stop.kind === 'end') {
        existing.mark = '출'
        existing.name = `${existing.name} (출발·도착)`
      }
      return
    }
    pins.set(stop.mapKey, {
      key: stop.mapKey,
      ...pt,
      kind: stop.kind,
      mark: stopMark(stop.kind, placeNo),
      name: stop.name,
    })
  })

  const order = course.stops.map((s) => s.name).join(', ')

  return (
    <figure className="flex flex-col gap-2">
      <div
        role="img"
        aria-label={`간이 지도: ${order} 순서로 이동해요`}
        className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border bg-muted/60"
      >
        <div className="absolute inset-x-10 top-6 bottom-8">
          <svg
            className="absolute inset-0 size-full overflow-visible"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {course.legs.map((leg, i) => {
              const a = points[i]
              const b = points[i + 1]
              if (!a || !b) return null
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
          {[...pins.values()].map((pin) => {
            const below = pin.y < 70
            return (
              <div
                key={pin.key}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                aria-hidden="true"
              >
                <StopDot kind={pin.kind} label={pin.mark} size="sm" />
                <span
                  className={cn(
                    'absolute rounded bg-background/90 px-1 text-xs font-semibold whitespace-nowrap text-foreground',
                    below ? 'top-full mt-0.5' : 'bottom-full mb-0.5',
                    pin.x > 75 ? 'right-0' : pin.x < 25 ? 'left-0' : 'left-1/2 -translate-x-1/2',
                  )}
                >
                  {pin.name}
                </span>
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
