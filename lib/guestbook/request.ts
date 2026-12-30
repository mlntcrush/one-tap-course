import { cleanEntries, type GuestbookEntry } from './entry'

/** 이보다 오래 걸리면 방명록을 쓸 수 없는 것으로 본다. 쉬던 DB가 깨어나는 시간보다 길게 둔다. */
export const WAIT_MS = 10_000

const URL = '/api/guestbook'

/** 최신 글부터. 거절, 오류, 시간 초과는 모두 null이다. */
export async function fetchEntries(fetchFn: typeof fetch = fetch): Promise<GuestbookEntry[] | null> {
  try {
    const response = await fetchFn(URL, { signal: AbortSignal.timeout(WAIT_MS) })
    return response.ok ? cleanEntries(await response.json()) : null
  } catch {
    return null
  }
}

export type PostResult = { status: 'saved'; entry: GuestbookEntry } | { status: 'limited' | 'failed' }

export async function postEntry(message: string, fetchFn: typeof fetch = fetch): Promise<PostResult> {
  try {
    const response = await fetchFn(URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message }),
      signal: AbortSignal.timeout(WAIT_MS),
    })
    // Vercel의 호출 제한에 걸리면 서버 함수까지 오지 않고 여기로 온다. PRD GB-6.
    if (response.status === 403 || response.status === 429) return { status: 'limited' }
    if (!response.ok) return { status: 'failed' }
    const [entry] = cleanEntries({ entries: [(await response.json())?.entry] }) ?? []
    return entry ? { status: 'saved', entry } : { status: 'failed' }
  } catch {
    return { status: 'failed' }
  }
}
