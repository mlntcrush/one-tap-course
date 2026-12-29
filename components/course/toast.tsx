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
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto flex w-full max-w-[480px] justify-center px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
    >
      {state.toast ? (
        <p
          key={state.toast.key}
          className="w-full animate-in rounded-xl bg-foreground px-4 py-3 text-base leading-relaxed text-background shadow-lg fade-in slide-in-from-bottom-2"
        >
          {lines.map((l, i) => (
            <span key={i} className={cn('block', i > 0 && 'text-sm opacity-80')}>
              {l}
            </span>
          ))}
        </p>
      ) : null}
    </div>
  )
}
