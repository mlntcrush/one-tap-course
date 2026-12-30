'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronLeftIcon } from 'lucide-react'
import { useGuestbook } from './guestbook-state'
import { btn, field, notice } from '@/components/course/bits'
import { cleanMessage, MAX_MESSAGE_LENGTH, tidy } from '@/lib/guestbook/entry'
import { cn } from '@/lib/utils'

const PROBLEM = {
  limited: '글을 너무 자주 남겼어요. 10분쯤 뒤에 다시 남겨 주세요',
  failed: '글을 남기지 못했어요. 잠시 뒤 다시 눌러 주세요',
}

/** C-1. 글을 남기면 게시판으로 간다. PRD 5.7절. */
export function WriteForm() {
  const { text, setText, sending, problem, send } = useGuestbook()
  const router = useRouter()
  const length = tidy(text).length
  const over = length - MAX_MESSAGE_LENGTH

  return (
    <>
      <div className="px-3">
        <Link href="/guestbook" className={btn.plain}>
          <ChevronLeftIcon className="size-5" aria-hidden="true" />
          방명록으로
        </Link>
      </div>

      <h1 className="px-5 text-2xl font-bold tracking-tight">글 남기기</h1>

      <form
        className="flex flex-col gap-2 px-5"
        onSubmit={async (e) => {
          e.preventDefault()
          // 뒤로 가기를 눌렀을 때 빈 글쓰기 화면이 나오지 않게 자리를 바꾼다
          if (await send()) router.replace('/guestbook')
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
          onChange={(e) => setText(e.target.value)}
          rows={5}
          placeholder="하고 싶은 말을 남겨 주세요"
          className={cn(field, 'min-h-36 resize-none px-4 py-3')}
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
        <button type="submit" className={btn.primary} disabled={!cleanMessage(text) || sending}>
          {sending ? '남기고 있어요' : '남기기'}
        </button>
        <p role="alert" className="text-center font-semibold break-keep text-destructive empty:hidden">
          {problem ? PROBLEM[problem] : null}
        </p>
      </form>
    </>
  )
}
