'use client'

import { useApp } from './app-state'
import { btn, notice } from './bits'
import { findPlanBlocker } from '@/lib/places/plan-blocker'
import { cn } from '@/lib/utils'

/** 확정한 코스의 장소를 카카오에서 다시 찾는 동안. 연결되지 않아도 확정을 풀지 않는다. */
export function RestoringScreen() {
  const { state, retryUnavailable } = useApp()
  const unavailable = findPlanBlocker(state.input, state.places) === 'unavailable'
  return (
    <main className="flex flex-col gap-6 px-5 pt-7 pb-24">
      <h1 className="text-2xl font-bold tracking-tight">확정한 코스</h1>
      {unavailable ? (
        <div role="alert" className={cn(notice, 'flex flex-col gap-3 p-4')}>
          <p className="text-lg font-semibold">지금은 장소를 찾을 수 없어요</p>
          <p className="text-muted-foreground">확정한 코스는 그대로 있어요</p>
          <button type="button" className={btn.onNotice} onClick={retryUnavailable}>
            다시 시도
          </button>
        </div>
      ) : (
        <p role="status" className="py-10 text-center text-muted-foreground">
          코스를 불러오고 있어요
        </p>
      )}
    </main>
  )
}
