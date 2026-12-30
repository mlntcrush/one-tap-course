'use client'

import { createContext, use, useEffect, useState } from 'react'
import { cleanMessage, type GuestbookEntry } from '@/lib/guestbook/entry'
import { fetchEntries, postEntry } from '@/lib/guestbook/request'

type GuestbookState = {
  entries: GuestbookEntry[] | 'loading' | 'unavailable'
  load: () => Promise<void>
  /** 쓰는 중인 글. 게시판에 다녀와도 남아 있다. */
  text: string
  setText: (text: string) => void
  sending: boolean
  problem: 'limited' | 'failed' | null
  /** 저장되면 true다. 실패하면 쓰던 글을 그대로 둔다. */
  send: () => Promise<boolean>
  /** 이번에 들어와서 마지막으로 남긴 글 */
  savedId: number | null
}

const Context = createContext<GuestbookState | null>(null)

export function useGuestbook() {
  const state = use(Context)
  if (!state) throw new Error('GuestbookProvider 안에서만 쓴다')
  return state
}

/** 게시판과 글 남기기 화면이 함께 쓴다. 그래서 남긴 글이 게시판에 바로 보인다. */
export function GuestbookProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<GuestbookState['entries']>('loading')
  const [text, setTextOnly] = useState('')
  const [sending, setSending] = useState(false)
  const [problem, setProblem] = useState<GuestbookState['problem']>(null)
  const [savedId, setSavedId] = useState<number | null>(null)

  const load = async () => {
    setEntries('loading')
    setEntries((await fetchEntries()) ?? 'unavailable')
  }

  useEffect(() => void load(), [])

  const setText = (next: string) => {
    setTextOnly(next)
    setProblem(null)
  }

  const send = async () => {
    const message = cleanMessage(text)
    if (!message || sending) return false
    setSending(true)
    setProblem(null)
    const posted = await postEntry(message)
    setSending(false)
    if (posted.status !== 'saved') {
      setProblem(posted.status)
      return false
    }
    setTextOnly('')
    setSavedId(posted.entry.id)
    if (Array.isArray(entries)) setEntries([posted.entry, ...entries])
    else void load()
    return true
  }

  return (
    <Context value={{ entries, load, text, setText, sending, problem, send, savedId }}>
      <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-6 bg-background pt-2 pb-16">
        {children}
      </main>
    </Context>
  )
}
