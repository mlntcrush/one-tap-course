import { CarTaxiFrontIcon, LockIcon, TriangleAlertIcon } from 'lucide-react'
import { PIN_LABEL, type PinMode, type StopKind } from '@/lib/mock-data'
import { cn } from '@/lib/utils'

export const btn = {
  primary:
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground',
  outline:
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-input bg-background px-4 text-base font-semibold text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:text-muted-foreground disabled:opacity-60',
  ghost:
    'inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-3 text-base font-medium text-foreground hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
}

export function PinBadge({ pin, className }: { pin: PinMode; className?: string }) {
  if (pin === 'none') return null
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-md border border-primary/30 bg-primary-soft px-1.5 py-0.5 text-xs font-semibold text-primary',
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
    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-caution/40 bg-caution-soft px-1.5 py-0.5 text-sm font-semibold text-caution">
      <CarTaxiFrontIcon className="size-3.5" aria-hidden="true" />
      택시 권장
    </span>
  )
}

export function LastTrainNotice() {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold text-caution">
      <TriangleAlertIcon className="size-3.5 shrink-0" aria-hidden="true" />
      막차 시간을 확인하세요
    </span>
  )
}

export function stopMark(kind: StopKind, index: number) {
  if (kind === 'origin') return '출'
  if (kind === 'end') return '도'
  if (kind === 'current') return '현'
  return String(index)
}

export function StopDot({
  kind,
  label,
  size = 'md',
}: {
  kind: StopKind
  label: string
  size?: 'sm' | 'md'
}) {
  const isPlace = kind === 'place'
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-bold tabular-nums',
        size === 'md' ? 'size-7 text-sm' : 'size-6 text-xs',
        isPlace
          ? 'bg-primary text-primary-foreground ring-3 ring-background'
          : 'border-[3px] border-primary bg-background text-primary',
      )}
    >
      {label}
    </span>
  )
}
