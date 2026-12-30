'use client'

import { useApp } from './app-state'
import { cn } from '@/lib/utils'

export function Toast() {
  const { state } = useApp()
  const lines = state.toast?.message.split('\n') ?? []
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 mx-auto flex w-full max-w-[480px] justify-center px-5',
        // "코스 짜기"와 그 위의 이유 글을 가리지 않는다
        state.screen === 'input' && 'mb-26',
      )}
    >
      {state.toast ? (
        <p
          key={state.toast.key}
          className={cn(
            'animate-in bg-foreground px-5 py-3 text-base font-semibold break-keep text-background fade-in slide-in-from-bottom-2',
            lines.length > 1 ? 'rounded-3xl' : 'rounded-4xl text-center',
          )}
        >
          {lines.map((l, i) => (
            <span key={i} className={cn('block', i > 0 && 'text-sm font-medium')}>
              {l}
            </span>
          ))}
        </p>
      ) : null}
    </div>
  )
}
