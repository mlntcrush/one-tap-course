'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronLeftIcon } from 'lucide-react'
import { btn, field, notice } from '@/components/course/bits'
import { cleanMessage, MAX_MESSAGE_LENGTH, tidy, writtenAt, type GuestbookEntry } from '@/lib/guestbook/entry'
import { fetchEntries, postEntry } from '@/lib/guestbook/request'
import { cn } from '@/lib/utils'

const PROBLEM = {
  limited: '글을 너무 자주 남겼어요. 10분쯤 뒤에 다시 남겨 주세요',
  failed: '글을 남기지 못했어요. 잠시 뒤 다시 눌러 주세요',
}

/** 이름 없이 글을 남기고 본다. PRD 5.7절. */
export function Guestbook() {
  const [entries, setEntries] = useState<GuestbookEntry[] | 'loading' | 'unavailable'>('loading')
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<'saved' | keyof typeof PROBLEM | null>(null)

  const load = async () => {
    setEntries('loading')
    setEntries((await fetchEntries()) ?? 'unavailable')
  }

  useEffect(() => void load(), [])

  const message = cleanMessage(text)
  const length = tidy(text).length
  const over = length - MAX_MESSAGE_LENGTH

  const send = async () => {
    if (!message || sending) return
    setSending(true)
    setResult(null)
    const posted = await postEntry(message)
    setSending(false)
    setResult(posted.status)
    if (posted.status !== 'saved') return // 쓰던 글은 그대로 둔다
    setText('')
    if (Array.isArray(entries)) setEntries([posted.entry, ...entries])
    else void load()
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-6 bg-background pt-2 pb-16">
      <div className="px-3">
        <Link href="/" className={btn.plain}>
          <ChevronLeftIcon className="size-5" aria-hidden="true" />
          코스 짜기로
        </Link>
      </div>

      <h1 className="px-5 text-2xl font-bold tracking-tight">방명록</h1>

      <form
        className="flex flex-col gap-2 px-5"
        onSubmit={(e) => {
          e.preventDefault()
          void send()
        }}
      >
        <p id="guestbook-notice" className={notice}>
          누구나 볼 수 있고 직접 지울 수 없어요. 이름, 연락처는 쓰지 말아 주세요
        </p>
        <label htmlFor="guestbook-text" className="sr-only">
          남길 글
        </label>
        <textarea
          id="guestbook-text"
          aria-describedby="guestbook-notice guestbook-count"
          aria-invalid={over > 0}
          value={text}
          disabled={sending}
          onChange={(e) => {
            setText(e.target.value)
            setResult(null)
          }}
          rows={3}
          placeholder="하고 싶은 말을 남겨 주세요"
          className={cn(field, 'min-h-28 resize-none px-4 py-3')}
        />
        <div className="flex items-center justify-between gap-2">
          <p aria-live="polite" className="font-semibold text-destructive">
            {over > 0 ? `${over}자 줄여 주세요` : ''}
          </p>
          <p
            id="guestbook-count"
            className={cn('tabular-nums', over > 0 ? 'font-bold text-destructive' : 'text-muted-foreground')}
          >
            {length} / {MAX_MESSAGE_LENGTH}
          </p>
        </div>
        <button type="submit" className={btn.primary} disabled={!message || sending}>
          {sending ? '남기고 있어요' : '남기기'}
        </button>
        <p role="status" className="text-center break-keep empty:hidden">
          {result === 'saved' ? '글을 남겼어요' : null}
          {result && result !== 'saved' ? (
            <span className="font-semibold text-destructive">{PROBLEM[result]}</span>
          ) : null}
        </p>
      </form>

      <section aria-labelledby="entries-heading" className="flex flex-col gap-2 px-5">
        <h2 id="entries-heading" className="text-xl font-bold tracking-tight">
          남긴 글
        </h2>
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
                <p className="text-lg break-keep wrap-anywhere whitespace-pre-wrap">{entry.message}</p>
                <time dateTime={entry.createdAt} className="text-muted-foreground tabular-nums">
                  {writtenAt(entry.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
