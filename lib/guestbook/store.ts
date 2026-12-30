import { neon } from '@neondatabase/serverless'
import type { GuestbookEntry } from './entry'

/** 한 번에 보여주는 글의 수. PRD GB-3. */
const MAX_ENTRIES = 50

export type GuestbookStore = {
  /** 최신 글부터 */
  list(): Promise<GuestbookEntry[]>
  add(message: string): Promise<GuestbookEntry>
}

/** Neon에 읽고 쓴다. 서버에서만 부른다. 글은 SQL에 이어 붙이지 않고 값으로 따로 넘긴다. */
export function neonStore(url: string): GuestbookStore {
  const sql = neon(url)
  return {
    async list() {
      const rows = await sql`
        select id, message, created_at from guestbook_entries order by id desc limit ${MAX_ENTRIES}`
      return rows.map(toEntry)
    },
    async add(message) {
      const rows = await sql`
        insert into guestbook_entries (message) values (${message}) returning id, message, created_at`
      return toEntry(rows[0])
    },
  }
}

const toEntry = (row: Record<string, unknown>): GuestbookEntry => ({
  id: row.id as number,
  message: row.message as string,
  createdAt: new Date(row.created_at as string | Date).toISOString(),
})
