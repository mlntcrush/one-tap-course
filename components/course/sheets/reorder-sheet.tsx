'use client'

import { useRef, useState } from 'react'
import { GripVerticalIcon } from 'lucide-react'
import { useApp, useDraft, useSheet } from '../app-state'
import { btn, PinBadge } from '../bits'
import { Sheet } from '../sheet'
import { COURSES, formatDuration, REORDER_START } from '@/lib/mock-data'
import { cn } from '@/lib/utils'

type Item = (typeof REORDER_START)[number]

export function ReorderSheet() {
  const { open, close } = useSheet('reorder')
  const { patch } = useApp()
  const [items, setItems] = useDraft<Item[]>(open, () => REORDER_START)
  const [moved, setMoved] = useDraft(open, () => false)
  const [drag, setDrag] = useState<{ id: string; target: number } | null>(null)
  const [announce, setAnnounce] = useState('')
  const rowRefs = useRef<Map<string, HTMLLIElement>>(new Map())

  const movable = items.filter((i) => i.pin === 'none')
  const pinned = items.filter((i) => i.pin !== 'none')
  const mine = COURSES.mine

  const commit = (from: number, to: number) => {
    if (from === to) return
    const next = [...movable]
    const [it] = next.splice(from, 1)
    next.splice(to, 0, it)
    setItems([...next, ...pinned])
    setMoved(true)
    setAnnounce(`${it.name}을(를) ${to + 1}번째로 옮겼어요`)
  }

  const targetFromY = (y: number) => {
    let t = 0
    movable.forEach((it, idx) => {
      const el = rowRefs.current.get(it.id)
      if (!el) return
      const r = el.getBoundingClientRect()
      if (y > r.top + r.height / 2) t = idx + 1
    })
    return t
  }

  const fromIndex = drag ? movable.findIndex((i) => i.id === drag.id) : -1
  // insertion slot index in [0, movable.length]; render line before row at that slot
  const showLineAt = drag && drag.target !== fromIndex && drag.target !== fromIndex + 1 ? drag.target : -1

  return (
    <Sheet
      open={open}
      onClose={close}
      title="순서 바꾸기"
      description="손잡이를 끌어 순서를 바꿔 주세요"
      footer={
        <>
          <button
            type="button"
            className={cn(btn.outline, 'flex-1')}
            onClick={() => {
              setItems(REORDER_START)
              setMoved(false)
            }}
          >
            처음 순서로
          </button>
          <button
            type="button"
            className={cn(btn.primary, 'flex-1')}
            onClick={() => patch({ hasMine: true, activeCourse: 'mine', sheet: null })}
          >
            완료
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ol className="flex flex-col" aria-label="방문 순서">
          {movable.map((it, idx) => (
            <li
              key={it.id}
              ref={(el) => {
                if (el) rowRefs.current.set(it.id, el)
                else rowRefs.current.delete(it.id)
              }}
              className="relative"
            >
              {showLineAt === idx ? <DropLine position="top" /> : null}
              <div
                className={cn(
                  'flex min-h-14 items-center gap-3 border-b border-border bg-background pl-1',
                  drag?.id === it.id && 'rounded-xl border-2 border-dashed border-primary bg-primary-soft',
                )}
              >
                <span
                  aria-hidden="true"
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground tabular-nums"
                >
                  {idx + 1}
                </span>
                <span className="min-w-0 flex-1 text-base font-semibold">{it.name}</span>
                <button
                  type="button"
                  aria-label={`${it.name} 옮기기. 위아래 화살표 키로 옮길 수 있어요`}
                  className="flex size-12 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId)
                    setDrag({ id: it.id, target: idx })
                  }}
                  onPointerMove={(e) => {
                    if (drag?.id !== it.id) return
                    const t = targetFromY(e.clientY)
                    if (t !== drag.target) setDrag({ id: it.id, target: t })
                  }}
                  onPointerUp={() => {
                    if (!drag) return
                    const to = drag.target > idx ? drag.target - 1 : drag.target
                    commit(idx, to)
                    setDrag(null)
                  }}
                  onPointerCancel={() => setDrag(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp' && idx > 0) {
                      e.preventDefault()
                      commit(idx, idx - 1)
                    } else if (e.key === 'ArrowDown' && idx < movable.length - 1) {
                      e.preventDefault()
                      commit(idx, idx + 1)
                    }
                  }}
                >
                  <GripVerticalIcon className="size-5" aria-hidden="true" />
                </button>
              </div>
              {showLineAt === movable.length && idx === movable.length - 1 ? (
                <DropLine position="bottom" />
              ) : null}
            </li>
          ))}
          {pinned.map((it, i) => (
            <li key={it.id} className="flex min-h-14 items-center gap-3 border-b border-border pl-1">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-full border-[3px] border-primary bg-background text-sm font-bold text-primary tabular-nums"
              >
                {movable.length + i + 1}
              </span>
              <span className="min-w-0 flex-1 text-base font-semibold text-muted-foreground">{it.name}</span>
              <PinBadge pin={it.pin} className="mr-2" />
            </li>
          ))}
        </ol>
        <p className="sr-only" aria-live="assertive">
          {announce}
        </p>

        {moved ? (
          <div aria-live="polite" className="flex flex-col gap-1 rounded-xl bg-muted px-4 py-3">
            <p className="text-base font-bold tabular-nums">
              {mine.end} 도착 · 예상 이동 {formatDuration(mine.moveMinutes)}
            </p>
            <p className="text-sm text-muted-foreground">{mine.note}</p>
          </div>
        ) : null}
      </div>
    </Sheet>
  )
}

function DropLine({ position }: { position: 'top' | 'bottom' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-x-0 z-10 flex items-center',
        position === 'top' ? '-top-1' : '-bottom-1',
      )}
    >
      <span className="size-2.5 rounded-full bg-primary" />
      <span className="h-1 flex-1 rounded-full bg-primary" />
    </span>
  )
}
