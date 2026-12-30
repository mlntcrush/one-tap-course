import type { Metadata } from 'next'
import { GuestbookProvider } from '@/components/guestbook/guestbook-state'

export const metadata: Metadata = {
  title: '방명록 - 한 번에 코스',
  // 누구나 쓰는 글이 검색 결과에 나오지 않게 한다
  robots: { index: false },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <GuestbookProvider>{children}</GuestbookProvider>
}
