// 서버와 브라우저가 함께 쓴다. DB 접속 주소를 여기에 두지 않는다.

/** 글 하나의 글자 수. PRD GB-2. `db/schema.sql`의 제한과 같아야 한다. */
export const MAX_MESSAGE_LENGTH = 200

export type GuestbookEntry = {
  id: number
  message: string
  /** ISO 8601 */
  createdAt: string
}

/** 앞뒤 빈칸을 빼고, 이어진 빈 줄은 하나로 줄인다. 글자 수는 이 글로 센다. */
export const tidy = (text: string) =>
  text
    .replace(/\r\n?/g, '\n')
    .replace(/\n\s*\n/g, '\n\n')
    .trim()

/** 저장할 수 있는 글이면 정리해서 돌려주고, 아니면 null이다. */
export function cleanMessage(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const message = tidy(value)
  return message !== '' && message.length <= MAX_MESSAGE_LENGTH ? message : null
}

/** 서버의 답에서 형식이 맞는 글만 고른다. 목록이 아니면 null이다. */
export function cleanEntries(body: unknown): GuestbookEntry[] | null {
  const entries = (body as { entries?: unknown } | null)?.entries
  return Array.isArray(entries) ? entries.filter(isEntry) : null
}

function isEntry(value: unknown): value is GuestbookEntry {
  const entry = value as Partial<GuestbookEntry> | null
  return (
    typeof entry?.id === 'number' &&
    typeof entry.message === 'string' &&
    typeof entry.createdAt === 'string' &&
    !Number.isNaN(Date.parse(entry.createdAt))
  )
}

const KOREAN_TIME = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** 예: 12월 30일 15:10 */
export const writtenAt = (createdAt: string) => KOREAN_TIME.format(new Date(createdAt))
