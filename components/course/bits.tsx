import { CarTaxiFrontIcon, LockIcon, TriangleAlertIcon } from 'lucide-react'
import { PIN_LABEL } from '@/lib/course/format'
import type { CourseStop } from '@/lib/course/trip'
import type { PinMode } from '@/lib/course/types'
import { cn } from '@/lib/utils'

const BUTTON =
  'press inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-lg leading-tight font-semibold disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground'

export const btn = {
  primary: `${BUTTON} bg-primary text-primary-foreground hover:bg-primary-strong active:bg-primary-strong`,
  secondary: `${BUTTON} bg-muted-strong text-foreground hover:bg-border active:bg-border`,
  /** 안내 상자 안에 두는 보조 버튼 */
  onNotice: `${BUTTON} bg-card text-foreground hover:bg-muted active:bg-muted`,
  plain:
    'press inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-2 text-base font-semibold text-foreground hover:bg-muted active:bg-muted',
}

/** 화면이나 시트에서 가장 큰 버튼. `btn.primary`와 함께 쓴다. */
export const bigButton = 'min-h-14 rounded-2xl'

/** 글자를 넣거나 고르는 칸 */
export const field =
  'w-full rounded-xl bg-muted text-lg text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:text-muted-foreground aria-invalid:ring-2 aria-invalid:ring-destructive aria-invalid:ring-inset'

export const notice = 'rounded-xl bg-brown-soft px-4 py-3 text-base break-keep text-foreground'

export function PinBadge({ pin, className }: { pin: PinMode; className?: string }) {
  if (pin === 'none') return null
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-md bg-brown-soft px-2 py-0.5 text-sm font-semibold text-brown',
        className,
      )}
    >
      <LockIcon className="size-3" aria-hidden="true" />
      {PIN_LABEL[pin]}
    </span>
  )
}

export function TaxiBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-caution-soft px-2 py-0.5 text-sm font-semibold text-caution">
      <CarTaxiFrontIcon className="size-3.5" aria-hidden="true" />
      택시 권장
    </span>
  )
}

export function LastTrainNotice() {
  return (
    <span className="inline-flex items-center gap-1 text-base font-semibold break-keep text-caution">
      <TriangleAlertIcon className="size-4 shrink-0" aria-hidden="true" />
      막차 시간을 확인하세요
    </span>
  )
}

export function StopDot({
  kind,
  label,
  size = 'md',
}: {
  kind: CourseStop['kind']
  label: string
  size?: 'sm' | 'md'
}) {
  const isPlace = kind === 'place'
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-bold tabular-nums',
        size === 'md' ? 'size-7 text-base' : 'size-6 text-xs',
        isPlace
          ? 'bg-primary text-primary-foreground'
          : 'border-3 border-primary bg-card text-primary',
      )}
    >
      {label}
    </span>
  )
}
