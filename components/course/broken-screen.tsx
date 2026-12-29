'use client'

import { Link2OffIcon } from 'lucide-react'
import { INITIAL_STATE, useApp } from './app-state'
import { btn } from './bits'
import { cn } from '@/lib/utils'

export function BrokenScreen() {
  const { replace } = useApp()
  return (
    <main className="flex min-h-dvh flex-col justify-center gap-6 px-6 py-12">
      <Link2OffIcon className="size-10 text-muted-foreground" aria-hidden="true" />
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-balance">링크를 읽을 수 없어요</h1>
        <p className="text-base leading-relaxed text-pretty text-muted-foreground">
          주소가 잘리지 않았는지 확인하고 친구에게 다시 받아 주세요
        </p>
      </div>
      <button
        type="button"
        className={cn(btn.primary, 'w-full')}
        onClick={() => replace({ ...INITIAL_STATE })}
      >
        새 코스 짜기
      </button>
    </main>
  )
}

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
