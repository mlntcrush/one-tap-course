'use client'

import Link from 'next/link'
import { ChevronLeftIcon, PencilIcon } from 'lucide-react'
import { useGuestbook } from './guestbook-state'
import { btn, notice } from '@/components/course/bits'
import { writtenAt } from '@/lib/guestbook/entry'
import { cn } from '@/lib/utils'

/** C. 남긴 글을 최신 것부터 본다. PRD 5.7절. */
export function Board() {
  const { entries, load, savedId } = useGuestbook()

  return (
    <>
      <div className="px-3">
        <Link href="/" className={btn.plain}>
          <ChevronLeftIcon className="size-5" aria-hidden="true" />
          코스 짜기로
        </Link>
      </div>

      <h1 className="px-5 text-2xl font-bold tracking-tight">방명록</h1>

      <div className="flex flex-col gap-2 px-5">
        <Link href="/guestbook/write" className={btn.primary}>
          <PencilIcon className="size-5" aria-hidden="true" />
          글 남기기
        </Link>
      </div>

      <section aria-label="남긴 글" className="px-5">
        {entries === 'loading' ? (
          <p role="status" className="py-6 text-center text-muted-foreground">
            글을 불러오고 있어요
          </p>
        ) : entries === 'unavailable' ? (
          <div role="alert" className={cn(notice, 'flex items-center justify-between gap-3 py-2 pr-2')}>
            <p className="font-semibold">지금은 방명록을 열 수 없어요</p>
            <button type="button" className={cn(btn.onNotice, 'shrink-0')} onClick={() => void load()}>
              다시 시도
            </button>
          </div>
        ) : entries.length === 0 ? (
          <p className="py-6 text-center text-muted-foreground">아직 남긴 글이 없어요</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {entries.map((entry) => (
              <li key={entry.id} className="flex flex-col gap-1 py-4">
                {entry.id === savedId ? (
                  <span className="self-start rounded-md bg-primary-soft px-2 py-0.5 text-sm font-semibold text-primary">
                    방금 남긴 글
                  </span>
                ) : null}
                <p className="text-lg break-keep wrap-anywhere whitespace-pre-wrap">{entry.message}</p>
                <time dateTime={entry.createdAt} className="text-muted-foreground tabular-nums">
                  {writtenAt(entry.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
