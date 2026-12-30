import { handleAdd, handleList } from '@/lib/guestbook/handle'
import { neonStore } from '@/lib/guestbook/store'

/** 화면이 기다리는 10초보다 길게 둔다. */
export const maxDuration = 15

const store = () => (process.env.DATABASE_URL ? neonStore(process.env.DATABASE_URL) : null)

export const GET = () => handleList(store())

export const POST = (request: Request) => handleAdd(request, store())
